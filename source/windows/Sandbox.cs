using System;
using System.ComponentModel;
using System.IO;
using System.Runtime.InteropServices;
using System.Security.AccessControl;
using System.Security.Principal;
using System.Text;
using Microsoft.Win32.SafeHandles;

namespace OrbitCyber
{
    // Windows counterpart of the macOS sandbox_init + setrlimit pair in native/worker.c.
    // The runner is started in an AppContainer without capabilities (no network,
    // no access to the user's files, only read access to the bundled runtime) and
    // inside a Job Object that limits CPU time, memory and child processes.
    sealed class SandboxedProcess : IDisposable
    {
        const string ContainerName = "studio.orbit.cyber.runner";
        public const long MemoryLimit = 512L * 1024 * 1024;
        public const long CpuLimitTicks = 3L * 10_000_000; // 3 s of user time, as RLIMIT_CPU

        static IntPtr containerSid;
        static readonly object gate = new object();

        IntPtr process, job;
        public Stream Input { get; private set; }
        public Stream Output { get; private set; }
        int finished;

        public static IntPtr ContainerSid()
        {
            lock (gate)
            {
                if (containerSid != IntPtr.Zero) return containerSid;
                int hr = CreateAppContainerProfile(ContainerName, "Orbit Cyber Python", "Изолированное выполнение учебного кода", IntPtr.Zero, 0, out IntPtr sid);
                if (hr == unchecked((int)0x800700B7)) hr = DeriveAppContainerSidFromAppContainerName(ContainerName, out sid);
                if (hr != 0) throw new Win32Exception(hr);
                containerSid = sid;
                return sid;
            }
        }

        // Read-only access to the runtime folder for the container. When the app lives in
        // Program Files the folder is already readable by ALL APPLICATION PACKAGES.
        public static void GrantRead(string dir)
        {
            var sid = new SecurityIdentifier(ContainerSid());
            var info = new DirectoryInfo(dir);
            var acl = info.GetAccessControl(AccessControlSections.Access);
            foreach (FileSystemAccessRule r in acl.GetAccessRules(true, true, typeof(SecurityIdentifier)))
            {
                if (r.IdentityReference.Equals(sid) && r.AccessControlType == AccessControlType.Allow &&
                    (r.FileSystemRights & FileSystemRights.ReadAndExecute) == FileSystemRights.ReadAndExecute) return;
            }
            acl.AddAccessRule(new FileSystemAccessRule(sid, FileSystemRights.ReadAndExecute,
                InheritanceFlags.ContainerInherit | InheritanceFlags.ObjectInherit, PropagationFlags.None, AccessControlType.Allow));
            info.SetAccessControl(acl);
        }

        public static SandboxedProcess Start(string exe, string args, string cwd)
        {
            var p = new SandboxedProcess();
            try { p.Launch(exe, args, cwd); return p; }
            catch { p.Dispose(); throw; }
        }

        void Launch(string exe, string args, string cwd)
        {
            var sa = new SECURITY_ATTRIBUTES { nLength = Marshal.SizeOf<SECURITY_ATTRIBUTES>(), bInheritHandle = true };
            if (!CreatePipe(out IntPtr inRead, out IntPtr inWrite, ref sa, 0)) throw new Win32Exception();
            if (!CreatePipe(out IntPtr outRead, out IntPtr outWrite, ref sa, 0)) { CloseHandle(inRead); CloseHandle(inWrite); throw new Win32Exception(); }
            SetHandleInformation(inWrite, 1, 0);
            SetHandleInformation(outRead, 1, 0);
            Input = new FileStream(new SafeFileHandle(inWrite, true), FileAccess.Write, 4096);
            Output = new FileStream(new SafeFileHandle(outRead, true), FileAccess.Read, 8192);

            IntPtr attrs = IntPtr.Zero, caps = IntPtr.Zero, handles = IntPtr.Zero, envBlock = IntPtr.Zero;
            try
            {
                job = CreateJobObject(IntPtr.Zero, null);
                if (job == IntPtr.Zero) throw new Win32Exception();
                var limits = new JOBOBJECT_EXTENDED_LIMIT_INFORMATION();
                limits.BasicLimitInformation.LimitFlags = 0x2000 /*KILL_ON_JOB_CLOSE*/ | 0x8 /*ACTIVE_PROCESS*/ | 0x100 /*PROCESS_MEMORY*/ | 0x2 /*PROCESS_TIME*/ | 0x400 /*DIE_ON_UNHANDLED_EXCEPTION*/;
                limits.BasicLimitInformation.ActiveProcessLimit = 1;
                limits.BasicLimitInformation.PerProcessUserTimeLimit = CpuLimitTicks;
                limits.ProcessMemoryLimit = (UIntPtr)(ulong)MemoryLimit;
                if (!SetInformationJobObject(job, 9, ref limits, Marshal.SizeOf<JOBOBJECT_EXTENDED_LIMIT_INFORMATION>())) throw new Win32Exception();
                var ui = new JOBOBJECT_BASIC_UI_RESTRICTIONS { UIRestrictionsClass = 0xFF };
                SetInformationJobObject(job, 4, ref ui, Marshal.SizeOf<JOBOBJECT_BASIC_UI_RESTRICTIONS>());

                var sc = new SECURITY_CAPABILITIES { AppContainerSid = ContainerSid() };
                caps = Marshal.AllocHGlobal(Marshal.SizeOf<SECURITY_CAPABILITIES>());
                Marshal.StructureToPtr(sc, caps, false);
                handles = Marshal.AllocHGlobal(IntPtr.Size * 2);
                Marshal.WriteIntPtr(handles, 0, inRead);
                Marshal.WriteIntPtr(handles, IntPtr.Size, outWrite);

                IntPtr size = IntPtr.Zero;
                InitializeProcThreadAttributeList(IntPtr.Zero, 2, 0, ref size);
                attrs = Marshal.AllocHGlobal(size);
                if (!InitializeProcThreadAttributeList(attrs, 2, 0, ref size)) throw new Win32Exception();
                if (!UpdateProcThreadAttribute(attrs, 0, (IntPtr)0x00020009 /*SECURITY_CAPABILITIES*/, caps, (IntPtr)Marshal.SizeOf<SECURITY_CAPABILITIES>(), IntPtr.Zero, IntPtr.Zero)) throw new Win32Exception();
                if (!UpdateProcThreadAttribute(attrs, 0, (IntPtr)0x00020002 /*HANDLE_LIST*/, handles, (IntPtr)(IntPtr.Size * 2), IntPtr.Zero, IntPtr.Zero)) throw new Win32Exception();

                var si = new STARTUPINFOEX();
                si.StartupInfo.cb = Marshal.SizeOf<STARTUPINFOEX>();
                si.StartupInfo.dwFlags = 0x100; // STARTF_USESTDHANDLES
                si.StartupInfo.hStdInput = inRead;
                si.StartupInfo.hStdOutput = outWrite;
                si.StartupInfo.hStdError = outWrite;
                si.lpAttributeList = attrs;

                // A minimal environment, as on macOS. CreateProcess needs the profile
                // variables to set up the AppContainer's own folders.
                var env = new StringBuilder("LANG=en_US.UTF-8\0");
                foreach (var name in new[] { "APPDATA", "LOCALAPPDATA", "SystemDrive", "SystemRoot", "TEMP", "TMP", "USERPROFILE", "windir" })
                {
                    var value = Environment.GetEnvironmentVariable(name);
                    if (!string.IsNullOrEmpty(value)) env.Append(name).Append('=').Append(value).Append('\0');
                }
                envBlock = Marshal.StringToHGlobalUni(env.Append('\0').ToString());
                var cmdline = new StringBuilder("\"" + exe + "\" " + args);
                const uint flags = 0x00080000 /*EXTENDED_STARTUPINFO_PRESENT*/ | 0x4 /*CREATE_SUSPENDED*/ | 0x08000000 /*CREATE_NO_WINDOW*/ | 0x400 /*CREATE_UNICODE_ENVIRONMENT*/;
                if (!CreateProcess(exe, cmdline, IntPtr.Zero, IntPtr.Zero, true, flags, envBlock, cwd, ref si, out PROCESS_INFORMATION pi)) throw new Win32Exception();
                process = pi.hProcess;
                if (!AssignProcessToJobObject(job, pi.hProcess))
                {
                    int err = Marshal.GetLastWin32Error();
                    TerminateProcess(pi.hProcess, 1); CloseHandle(pi.hThread);
                    throw new Win32Exception(err);
                }
                ResumeThread(pi.hThread);
                CloseHandle(pi.hThread);
            }
            finally
            {
                CloseHandle(inRead);
                CloseHandle(outWrite);
                if (attrs != IntPtr.Zero) { DeleteProcThreadAttributeList(attrs); Marshal.FreeHGlobal(attrs); }
                if (caps != IntPtr.Zero) Marshal.FreeHGlobal(caps);
                if (handles != IntPtr.Zero) Marshal.FreeHGlobal(handles);
                if (envBlock != IntPtr.Zero) Marshal.FreeHGlobal(envBlock);
            }
        }

        public bool IsRunning => process != IntPtr.Zero && WaitForSingleObject(process, 0) == 0x102;

        public void Kill() { if (job != IntPtr.Zero) TerminateJobObject(job, 137); }

        public int WaitForExit()
        {
            WaitForSingleObject(process, 0xFFFFFFFF);
            GetExitCodeProcess(process, out uint code);
            return unchecked((int)code);
        }

        public void Dispose()
        {
            if (System.Threading.Interlocked.Exchange(ref finished, 1) == 1) return;
            try { Input?.Dispose(); } catch { }
            try { Output?.Dispose(); } catch { }
            if (job != IntPtr.Zero) CloseHandle(job); // KILL_ON_JOB_CLOSE ends the runner
            if (process != IntPtr.Zero) CloseHandle(process);
            job = process = IntPtr.Zero;
        }

        // ---- interop ----
        [StructLayout(LayoutKind.Sequential)] struct SECURITY_ATTRIBUTES { public int nLength; public IntPtr lpSecurityDescriptor; public bool bInheritHandle; }
        [StructLayout(LayoutKind.Sequential)] struct SECURITY_CAPABILITIES { public IntPtr AppContainerSid; public IntPtr Capabilities; public uint CapabilityCount; public uint Reserved; }
        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        struct STARTUPINFO
        {
            public int cb; public string lpReserved, lpDesktop, lpTitle;
            public int dwX, dwY, dwXSize, dwYSize, dwXCountChars, dwYCountChars, dwFillAttribute, dwFlags;
            public short wShowWindow, cbReserved2; public IntPtr lpReserved2, hStdInput, hStdOutput, hStdError;
        }
        [StructLayout(LayoutKind.Sequential)] struct STARTUPINFOEX { public STARTUPINFO StartupInfo; public IntPtr lpAttributeList; }
        [StructLayout(LayoutKind.Sequential)] struct PROCESS_INFORMATION { public IntPtr hProcess, hThread; public int dwProcessId, dwThreadId; }
        [StructLayout(LayoutKind.Sequential)]
        struct JOBOBJECT_BASIC_LIMIT_INFORMATION
        {
            public long PerProcessUserTimeLimit, PerJobUserTimeLimit; public uint LimitFlags;
            public UIntPtr MinimumWorkingSetSize, MaximumWorkingSetSize; public uint ActiveProcessLimit;
            public UIntPtr Affinity; public uint PriorityClass, SchedulingClass;
        }
        [StructLayout(LayoutKind.Sequential)] struct IO_COUNTERS { public ulong a, b, c, d, e, f; }
        [StructLayout(LayoutKind.Sequential)]
        struct JOBOBJECT_EXTENDED_LIMIT_INFORMATION
        {
            public JOBOBJECT_BASIC_LIMIT_INFORMATION BasicLimitInformation; public IO_COUNTERS IoInfo;
            public UIntPtr ProcessMemoryLimit, JobMemoryLimit, PeakProcessMemoryUsed, PeakJobMemoryUsed;
        }
        [StructLayout(LayoutKind.Sequential)] struct JOBOBJECT_BASIC_UI_RESTRICTIONS { public uint UIRestrictionsClass; }

        [DllImport("userenv.dll", CharSet = CharSet.Unicode)] static extern int CreateAppContainerProfile(string name, string display, string description, IntPtr caps, uint count, out IntPtr sid);
        [DllImport("userenv.dll", CharSet = CharSet.Unicode)] static extern int DeriveAppContainerSidFromAppContainerName(string name, out IntPtr sid);
        [DllImport("kernel32.dll", SetLastError = true)] static extern bool CreatePipe(out IntPtr read, out IntPtr write, ref SECURITY_ATTRIBUTES sa, int size);
        [DllImport("kernel32.dll", SetLastError = true)] static extern bool SetHandleInformation(IntPtr h, uint mask, uint flags);
        [DllImport("kernel32.dll", SetLastError = true)] static extern bool CloseHandle(IntPtr h);
        [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode)] static extern IntPtr CreateJobObject(IntPtr sa, string name);
        [DllImport("kernel32.dll", SetLastError = true)] static extern bool SetInformationJobObject(IntPtr job, int cls, ref JOBOBJECT_EXTENDED_LIMIT_INFORMATION info, int size);
        [DllImport("kernel32.dll", SetLastError = true)] static extern bool SetInformationJobObject(IntPtr job, int cls, ref JOBOBJECT_BASIC_UI_RESTRICTIONS info, int size);
        [DllImport("kernel32.dll", SetLastError = true)] static extern bool AssignProcessToJobObject(IntPtr job, IntPtr process);
        [DllImport("kernel32.dll", SetLastError = true)] static extern bool TerminateJobObject(IntPtr job, uint code);
        [DllImport("kernel32.dll", SetLastError = true)] static extern bool TerminateProcess(IntPtr process, uint code);
        [DllImport("kernel32.dll", SetLastError = true)] static extern bool InitializeProcThreadAttributeList(IntPtr list, int count, int flags, ref IntPtr size);
        [DllImport("kernel32.dll", SetLastError = true)] static extern bool UpdateProcThreadAttribute(IntPtr list, uint flags, IntPtr attr, IntPtr value, IntPtr size, IntPtr prev, IntPtr ret);
        [DllImport("kernel32.dll")] static extern void DeleteProcThreadAttributeList(IntPtr list);
        [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
        static extern bool CreateProcess(string app, StringBuilder cmd, IntPtr pa, IntPtr ta, bool inherit, uint flags, IntPtr env, string cwd, ref STARTUPINFOEX si, out PROCESS_INFORMATION pi);
        [DllImport("kernel32.dll")] static extern uint ResumeThread(IntPtr thread);
        [DllImport("kernel32.dll")] static extern uint WaitForSingleObject(IntPtr h, uint ms);
        [DllImport("kernel32.dll")] static extern bool GetExitCodeProcess(IntPtr h, out uint code);
    }
}
