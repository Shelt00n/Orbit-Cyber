using System;
using System.Collections;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Win32;

namespace OrbitCyber
{
    // Windows counterpart of native/main.swift: one window with the web interface,
    // local storage of progress, backup export/import and the Python runner.
    sealed class MainForm : Form
    {
        static readonly string AppDir = AppDomain.CurrentDomain.BaseDirectory;
        static readonly string Res = Path.Combine(AppDir, "resources");
        static readonly string Runtime = Path.Combine(AppDir, "runtime");
        static readonly string Support = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "Orbit Cyber");
        static readonly string StateFile = Path.Combine(Support, "academy.json");
        static readonly string FrameFile = Path.Combine(Support, "window.txt");
        static readonly string WebData = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Orbit Cyber", "WebView2");
        const int MaxSize = 20 * 1024 * 1024;
        const string Host = "orbit-cyber.example";
        static readonly string HomeUrl = "https://" + Host + "/index.html";

        readonly WebView2 web = new WebView2();
        readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength = int.MaxValue, RecursionLimit = 200 };
        SandboxedProcess current;
        bool closing, loaded, closeNow, granted;
        string theme = "auto";

        public MainForm()
        {
            Text = "Orbit Cyber";
            try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }
            AutoScaleMode = AutoScaleMode.Dpi;
            BackColor = SystemDark() ? ColorTranslator.FromHtml("#191b1f") : Color.White;
            web.DefaultBackgroundColor = BackColor;
            web.Dock = DockStyle.Fill;
            Controls.Add(web);
            RestoreFrame();
            Load += async (s, e) => await Init();
            SystemEvents.UserPreferenceChanged += OnSystemTheme;
        }

        protected override void OnHandleCreated(EventArgs e) { base.OnHandleCreated(e); ApplyTitleBar(); }

        float Scale96 => DeviceDpi / 96f;

        void RestoreFrame()
        {
            MinimumSize = new Size((int)(620 * Scale96), (int)(460 * Scale96));
            var area = Screen.PrimaryScreen.WorkingArea;
            Size = new Size(Math.Min(area.Width - 24, (int)(1320 * Scale96)), Math.Min(area.Height - 54, (int)(850 * Scale96)));
            StartPosition = FormStartPosition.CenterScreen;
            try
            {
                var v = File.ReadAllText(FrameFile).Split(',').Select(int.Parse).ToArray();
                var r = new Rectangle(v[0], v[1], v[2], v[3]);
                if (v.Length == 5 && r.Width >= MinimumSize.Width && r.Height >= MinimumSize.Height &&
                    Screen.AllScreens.Any(sc => sc.WorkingArea.IntersectsWith(r)))
                {
                    StartPosition = FormStartPosition.Manual;
                    Bounds = r;
                    if (v[4] == 1) WindowState = FormWindowState.Maximized;
                }
            }
            catch { }
        }

        void SaveFrame()
        {
            try
            {
                var r = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
                Directory.CreateDirectory(Support);
                File.WriteAllText(FrameFile, string.Join(",", r.X, r.Y, r.Width, r.Height, WindowState == FormWindowState.Maximized ? 1 : 0));
            }
            catch { }
        }

        public void Present()
        {
            if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;
            Show();
            Activate();
            BringToFront();
        }

        async Task Init()
        {
            try
            {
                var env = await CoreWebView2Environment.CreateAsync(null, WebData, new CoreWebView2EnvironmentOptions { Language = "ru" });
                await web.EnsureCoreWebView2Async(env);
            }
            catch (WebView2RuntimeNotFoundException)
            {
                MessageBox.Show(this, "Для работы Orbit Cyber нужен компонент Microsoft Edge WebView2 Runtime. Он входит в Windows 11; для Windows 10 его можно скачать на сайте Microsoft.",
                    "Orbit Cyber", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                OpenExternal("https://developer.microsoft.com/microsoft-edge/webview2/");
                closeNow = true; Close(); return;
            }
            var core = web.CoreWebView2;
            var st = core.Settings;
            st.AreDevToolsEnabled = false;
            st.AreBrowserAcceleratorKeysEnabled = false;
            st.IsStatusBarEnabled = false;
            st.IsZoomControlEnabled = false;
            st.IsPinchZoomEnabled = false;
            st.IsGeneralAutofillEnabled = false;
            st.IsPasswordAutosaveEnabled = false;
            st.IsSwipeNavigationEnabled = false;
            st.AreHostObjectsAllowed = false;
            core.SetVirtualHostNameToFolderMapping(Host, Res, CoreWebView2HostResourceAccessKind.Deny);
            // The interface talks to the host through window.webkit.messageHandlers.orbit, as in WKWebView.
            await core.AddScriptToExecuteOnDocumentCreatedAsync(
                "window.webkit={messageHandlers:{orbit:{postMessage:m=>window.chrome.webview.postMessage(m)}}}");
            core.WebMessageReceived += OnMessage;
            core.NavigationStarting += OnNavigation;
            core.NewWindowRequested += (s, e) => { e.Handled = true; OpenExternal(e.Uri); };
            core.DownloadStarting += (s, e) => { e.Cancel = true; e.Handled = true; };
            core.ProcessFailed += (s, e) =>
            {
                if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited || e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessUnresponsive)
                { loaded = false; core.Navigate(HomeUrl); }
            };
            core.ContextMenuRequested += OnContextMenu;
            web.CoreWebView2.Profile.PreferredColorScheme = CoreWebView2PreferredColorScheme.Auto;
            web.ZoomFactor = 1;
            core.Navigate(HomeUrl);
        }

        static readonly HashSet<string> editItems = new HashSet<string> { "undo", "redo", "cut", "copy", "paste", "pasteAndMatchStyle", "selectAll", "emoji" };

        void OnContextMenu(object sender, CoreWebView2ContextMenuRequestedEventArgs e)
        {
            var items = e.MenuItems;
            for (int i = items.Count - 1; i >= 0; i--)
                if (items[i].Kind != CoreWebView2ContextMenuItemKind.Separator && !editItems.Contains(items[i].Name)) items.RemoveAt(i);
            while (items.Count > 0 && items[0].Kind == CoreWebView2ContextMenuItemKind.Separator) items.RemoveAt(0);
            while (items.Count > 0 && items[items.Count - 1].Kind == CoreWebView2ContextMenuItemKind.Separator) items.RemoveAt(items.Count - 1);
            for (int i = items.Count - 1; i > 0; i--)
                if (items[i].Kind == CoreWebView2ContextMenuItemKind.Separator && items[i - 1].Kind == CoreWebView2ContextMenuItemKind.Separator) items.RemoveAt(i);
            if (items.Count == 0) e.Handled = true;
        }

        // Menu shortcuts of the macOS version: Ctrl+1 home, Ctrl+W / Ctrl+Q close.
        // Ctrl+K, Ctrl+, and Ctrl+Enter are handled by the page itself.
        // The WinForms WebView2 control forwards accelerator keys here.
        protected override bool ProcessCmdKey(ref Message msg, Keys keyData)
        {
            switch (keyData)
            {
                case Keys.Control | Keys.D1:
                case Keys.Control | Keys.NumPad1:
                    Send("home"); return true;
                case Keys.Control | Keys.W:
                case Keys.Control | Keys.Q:
                    BeginInvoke((Action)Close); return true;
            }
            return base.ProcessCmdKey(ref msg, keyData);
        }

        void OnNavigation(object sender, CoreWebView2NavigationStartingEventArgs e)
        {
            if (e.Uri == HomeUrl) return;
            e.Cancel = true;
            if (e.IsUserInitiated) OpenExternal(e.Uri);
        }

        static void OpenExternal(string uri)
        {
            if (Uri.TryCreate(uri, UriKind.Absolute, out var u) && u.Scheme == Uri.UriSchemeHttps)
                try { Process.Start(new ProcessStartInfo(u.AbsoluteUri) { UseShellExecute = true }); } catch { }
        }

        void Send(string kind, object value = null) => SendRaw(kind, json.Serialize(value ?? ""));

        void SendRaw(string kind, string valueJson)
        {
            if (web.CoreWebView2 == null) return;
            _ = web.CoreWebView2.ExecuteScriptAsync("window.receive(" + json.Serialize(kind) + "," + valueJson + ")");
        }

        static string Bounded(string path)
        {
            var info = new FileInfo(path);
            if (!info.Exists || (info.Attributes & (FileAttributes.Directory | FileAttributes.Device)) != 0 || info.Length > MaxSize)
                throw new IOException("Файл слишком большой или не является обычным файлом.");
            var text = Encoding.UTF8.GetString(File.ReadAllBytes(path));
            return text.Length > 0 && text[0] == '﻿' ? text.Substring(1) : text;
        }

        static void WriteAtomic(string path, byte[] bytes)
        {
            var tmp = path + ".tmp";
            File.WriteAllBytes(tmp, bytes);
            if (File.Exists(path)) File.Replace(tmp, path, null, true);
            else File.Move(tmp, path);
        }

        void OnMessage(object sender, CoreWebView2WebMessageReceivedEventArgs e)
        {
            if (e.Source != HomeUrl) return;
            Dictionary<string, object> d;
            try { d = json.Deserialize<Dictionary<string, object>>(e.WebMessageAsJson); } catch { return; }
            if (d == null || !(d.TryGetValue("op", out var o) && o is string op)) return;
            try
            {
                switch (op)
                {
                    case "load":
                        loaded = true;
                        Send("load", File.Exists(StateFile) ? Bounded(StateFile) : "");
                        break;
                    case "save":
                    case "export":
                        {
                            if (!(d.TryGetValue("raw", out var r) && r is string raw)) return;
                            var bytes = new UTF8Encoding(false).GetBytes(raw);
                            Dictionary<string, object> j = null;
                            try { j = json.Deserialize<Dictionary<string, object>>(raw); } catch { }
                            if (bytes.Length > MaxSize || j == null || !(j.TryGetValue("version", out var ver) && ver is int v && v == 2))
                                throw new IOException("Не удалось записать данные.");
                            if (op == "save")
                            {
                                Directory.CreateDirectory(Support);
                                WriteAtomic(StateFile, bytes);
                            }
                            else
                            {
                                using var dlg = new SaveFileDialog { FileName = "Orbit-Cyber.json", Filter = "JSON (*.json)|*.json", DefaultExt = "json", AddExtension = true, OverwritePrompt = true };
                                if (dlg.ShowDialog(this) == DialogResult.OK)
                                {
                                    try { WriteAtomic(dlg.FileName, bytes); Send("toast", "Копия сохранена"); }
                                    catch (Exception ex) { Send("toast", ex.Message); }
                                }
                            }
                            break;
                        }
                    case "import":
                        {
                            using var dlg = new OpenFileDialog { Filter = "JSON (*.json)|*.json", Multiselect = false, CheckFileExists = true };
                            if (dlg.ShowDialog(this) == DialogResult.OK)
                            {
                                try { Send("preview", Bounded(dlg.FileName)); }
                                catch (Exception ex) { Send("toast", ex.Message); }
                            }
                            break;
                        }
                    case "run": Python(d); break;
                    case "stop": Stop(); break;
                    case "theme":
                        theme = d.TryGetValue("mode", out var m) && m is string mode ? mode : "auto";
                        ApplyTitleBar();
                        break;
                    case "quit-ready":
                        if (closing) { closeNow = true; BeginInvoke((Action)Close); }
                        break;
                }
            }
            catch (Exception ex) { Send("toast", "Ошибка локальных данных. " + ex.Message); }
        }

        // ---- theme ----

        static bool SystemDark()
        {
            try { return Registry.GetValue(@"HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize", "AppsUseLightTheme", 1) is int v && v == 0; }
            catch { return false; }
        }

        void OnSystemTheme(object sender, UserPreferenceChangedEventArgs e)
        {
            if (theme == "auto" && IsHandleCreated) BeginInvoke((Action)ApplyTitleBar);
        }

        [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int value, int size);

        void ApplyTitleBar()
        {
            if (!IsHandleCreated) return;
            bool dark = theme == "dark" || (theme != "light" && SystemDark());
            int on = dark ? 1 : 0;
            DwmSetWindowAttribute(Handle, 20, ref on, 4);
            BackColor = dark ? ColorTranslator.FromHtml("#191b1f") : Color.White;
            if (web.CoreWebView2 != null)
                web.CoreWebView2.Profile.PreferredColorScheme = theme == "light" ? CoreWebView2PreferredColorScheme.Light
                    : theme == "dark" ? CoreWebView2PreferredColorScheme.Dark : CoreWebView2PreferredColorScheme.Auto;
        }

        // ---- Python runner ----

        void Stop()
        {
            var p = current;
            current = null;
            if (p != null) { try { p.Kill(); } catch { } }
        }

        void Python(Dictionary<string, object> req)
        {
            var inputs = new List<List<string>>();
            bool valid = req.TryGetValue("code", out var c) && c is string code && Encoding.UTF8.GetByteCount(code) <= 32000 &&
                req.TryGetValue("inputs", out var i) && i is IList list && list.Count <= 12;
            if (valid)
            {
                foreach (var row in (IList)req["inputs"])
                {
                    if (!(row is IList cells) || cells.Cast<object>().Any(x => !(x is string))) { valid = false; break; }
                    inputs.Add(cells.Cast<string>().ToList());
                }
            }
            byte[] input = null;
            if (valid)
            {
                input = new UTF8Encoding(false).GetBytes(json.Serialize(new Dictionary<string, object> { ["code"] = req["code"], ["inputs"] = inputs }));
                valid = input.Length < 110000;
            }
            if (!valid) { Send("failure", "Слишком большой запрос"); return; }
            Stop();
            SandboxedProcess p;
            try
            {
                if (!granted) { try { SandboxedProcess.GrantRead(Runtime); } catch { } granted = true; }
                p = SandboxedProcess.Start(Path.Combine(Runtime, "python.exe"),
                    "-I -S -B -X utf8 \"" + Path.Combine(Runtime, "runner.py") + "\"", Runtime);
            }
            catch (System.ComponentModel.Win32Exception)
            {
                Send("failure", "Windows не разрешила создать изолированный процесс. Код не запускался.");
                return;
            }
            catch (Exception ex) { Send("failure", ex.Message); return; }
            current = p;
            Task.Run(() =>
            {
                try { p.Input.Write(input, 0, input.Length); } catch { }
                try { p.Input.Dispose(); } catch { }
            });
            var timer = new System.Windows.Forms.Timer { Interval = 4000 };
            timer.Tick += (s, e) =>
            {
                timer.Dispose();
                if (current == p && p.IsRunning) { Stop(); Send("failure", "Превышено время выполнения (4 с). Проверь условие цикла."); }
            };
            timer.Start();
            Task.Run(() =>
            {
                var data = new MemoryStream();
                var buf = new byte[8192];
                try
                {
                    int n;
                    while ((n = p.Output.Read(buf, 0, buf.Length)) > 0)
                    {
                        data.Write(buf, 0, n);
                        if (data.Length > 65536) { p.Kill(); break; }
                    }
                }
                catch { }
                int status = p.WaitForExit();
                p.Dispose();
                try
                {
                    BeginInvoke((Action)(() =>
                    {
                        if (current != p) return;
                        current = null;
                        if (data.Length > 65536) { Send("failure", "Превышен предел вывода (64 КБ)"); return; }
                        string text = Encoding.UTF8.GetString(data.ToArray());
                        object[] result = null;
                        if (status == 0) { try { result = json.DeserializeObject(text) as object[]; } catch { } }
                        if (result != null && result.Length == inputs.Count && result.All(x => x is Dictionary<string, object>)) SendRaw("results", text);
                        else Send("failure", "Процесс остановлен. Проверь время, объём памяти и формат результата.");
                    }));
                }
                catch (InvalidOperationException) { }
            });
        }

        // ---- closing: flush unsaved progress first, as applicationShouldTerminate does ----

        protected override void OnFormClosing(FormClosingEventArgs e)
        {
            Stop();
            if (!loaded || closeNow || web.CoreWebView2 == null) { SaveFrame(); base.OnFormClosing(e); return; }
            e.Cancel = true;
            if (closing) return;
            closing = true;
            // Messages from the page arrive in order: once quit-ready comes back, the save before it is on disk.
            _ = web.CoreWebView2.ExecuteScriptAsync("window.flush();window.chrome.webview.postMessage({op:'quit-ready'})");
            var fallback = new System.Windows.Forms.Timer { Interval = 3000 };
            fallback.Tick += (s, a) => { fallback.Dispose(); closeNow = true; Close(); };
            fallback.Start();
        }

        protected override void OnFormClosed(FormClosedEventArgs e)
        {
            SystemEvents.UserPreferenceChanged -= OnSystemTheme;
            base.OnFormClosed(e);
        }
    }
}
