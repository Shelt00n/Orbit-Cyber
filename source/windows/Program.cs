using System;
using System.Threading;
using System.Windows.Forms;

namespace OrbitCyber
{
    static class Program
    {
        [STAThread]
        static void Main()
        {
            // One window per user, like the macOS app: a second launch brings the first one forward.
            using var single = new Mutex(true, @"Local\studio.orbit.cyber.academy", out bool first);
            using var wake = new EventWaitHandle(false, EventResetMode.AutoReset, @"Local\studio.orbit.cyber.academy.activate");
            if (!first) { wake.Set(); return; }
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            var form = new MainForm();
            var waiter = new Thread(() =>
            {
                while (true)
                {
                    wake.WaitOne();
                    try { form.BeginInvoke((Action)form.Present); } catch { return; }
                }
            }) { IsBackground = true };
            waiter.Start();
            Application.Run(form);
        }
    }
}
