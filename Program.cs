using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Windows.Forms;
using Microsoft.Win32;

namespace AutoTaskKiller
{
    public class MainForm : Form
    {
        private NotifyIcon trayIcon;
        private ContextMenu trayMenu;
        private Timer timer;
        
        private TextBox txtProcess;
        private DateTimePicker timeStart;
        private DateTimePicker timeEnd;
        private CheckBox chkEnabled;
        private CheckBox chkStartup;
        private Button btnSave;
        private Label lblStatus;

        private string configPath = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "config.ini");

        public MainForm()
        {
            InitializeComponent();
            LoadConfig();
            InitializeTray();
            InitializeTimer();
            
            // Start minimized if launched from startup
            // For now, simpler to just always show tray.
            this.SizeChanged += MainForm_SizeChanged;
        }

        private void InitializeComponent()
        {
            this.Text = "Auto Task Killer";
            this.Size = new Size(300, 300);
            this.FormBorderStyle = FormBorderStyle.FixedSingle;
            this.MaximizeBox = false;
            this.StartPosition = FormStartPosition.CenterScreen;

            int y = 20;
            int margin = 10;
            
            // Process Name
            var lblProcess = new Label { Text = "Target Process:", Location = new Point(margin, y), AutoSize = true };
            this.Controls.Add(lblProcess);
            y += 20;
            txtProcess = new TextBox { Text = "PTRJ_IFES_Integrator.exe", Location = new Point(margin, y), Width = 260 };
            this.Controls.Add(txtProcess);
            y += 30;

            // Start Time
            var lblStart = new Label { Text = "Start Time:", Location = new Point(margin, y), AutoSize = true };
            this.Controls.Add(lblStart);
            y += 20;
            timeStart = new DateTimePicker { Format = DateTimePickerFormat.Time, ShowUpDown = true, Location = new Point(margin, y), Width = 100 };
            this.Controls.Add(timeStart);
            
            // End Time
            var lblEnd = new Label { Text = "End Time:", Location = new Point(160, y - 20), AutoSize = true };
            this.Controls.Add(lblEnd);
            timeEnd = new DateTimePicker { Format = DateTimePickerFormat.Time, ShowUpDown = true, Location = new Point(160, y), Width = 100 };
            this.Controls.Add(timeEnd);
            y += 40;

            // Enabled Checkbox
            chkEnabled = new CheckBox { Text = "Enable Auto Kill", Location = new Point(margin, y), AutoSize = true, Checked = true };
            this.Controls.Add(chkEnabled);
            y += 30;

            // Startup Checkbox
            chkStartup = new CheckBox { Text = "Run on Startup", Location = new Point(margin, y), AutoSize = true };
            this.Controls.Add(chkStartup);
            y += 40;

            // Save Button
            btnSave = new Button { Text = "Save Settings", Location = new Point(margin, y), Width = 260, Height = 30 };
            btnSave.Click += BtnSave_Click;
            this.Controls.Add(btnSave);
            y += 40;

            // Status Label
            lblStatus = new Label { Text = "", Location = new Point(margin, y), AutoSize = true, ForeColor = Color.Blue };
            this.Controls.Add(lblStatus);
        }

        private void InitializeTray()
        {
            trayMenu = new ContextMenu();
            trayMenu.MenuItems.Add("Execute Kill Now", OnKillNow);
            trayMenu.MenuItems.Add("Open", OnOpen);
            trayMenu.MenuItems.Add("-");
            trayMenu.MenuItems.Add("Exit", OnExit);

            trayIcon = new NotifyIcon();
            trayIcon.Text = "Auto Task Killer";
            // Use system icon as fallback if no ico file
            trayIcon.Icon = SystemIcons.Application; 
            trayIcon.ContextMenu = trayMenu;
            trayIcon.Visible = true;
            trayIcon.DoubleClick += OnOpen;
        }

        private void InitializeTimer()
        {
            timer = new Timer();
            timer.Interval = 1000; // Check every 1 second
            timer.Tick += Timer_Tick;
            timer.Start();
        }

        private void Timer_Tick(object sender, EventArgs e)
        {
            if (!chkEnabled.Checked) return;

            DateTime now = DateTime.Now;
            TimeSpan start = timeStart.Value.TimeOfDay;
            TimeSpan end = timeEnd.Value.TimeOfDay;
            TimeSpan current = now.TimeOfDay;

            bool inRange = false;
            if (start <= end)
            {
                // Normal range (e.g. 09:00 to 17:00)
                inRange = current >= start && current <= end;
            }
            else
            {
                // Overnight range (e.g. 21:00 to 04:00)
                inRange = current >= start || current <= end;
            }

            if (inRange)
            {
                KillProcessSafe();
            }
        }

        private void KillProcessSafe()
        {
            string target = txtProcess.Text.Trim();
            if (string.IsNullOrEmpty(target)) return;

            // Remove .exe extension if present for searching, but Process.GetProcessesByName usually needs name without extension
            string procName = target;
            if (procName.EndsWith(".exe", StringComparison.OrdinalIgnoreCase))
                procName = procName.Substring(0, procName.Length - 4);

            try
            {
                foreach (var process in Process.GetProcessesByName(procName))
                {
                    process.Kill();
                    ShowBalloon(string.Format("Killed process: {0}", target));
                }
            }
            catch (Exception ex)
            {
                // Silently fail or log if needed
            }
        }

        private void BtnSave_Click(object sender, EventArgs e)
        {
            SaveConfig();
            SetStartup(chkStartup.Checked);
            lblStatus.Text = "Settings saved!";
            
            // Check immediately upon save if currently in range
            Timer_Tick(null, null);
        }

        private void MainForm_SizeChanged(object sender, EventArgs e)
        {
            if (this.WindowState == FormWindowState.Minimized)
            {
                this.Hide();
            }
        }

        private void OnOpen(object sender, EventArgs e)
        {
            this.Show();
            this.WindowState = FormWindowState.Normal;
            this.Activate();
        }

        private void OnKillNow(object sender, EventArgs e)
        {
            KillProcessSafe();
        }

        private bool allowExit = false;

        private void OnExit(object sender, EventArgs e)
        {
            allowExit = true;
            trayIcon.Visible = false;
            Application.Exit();
        }

        protected override void OnFormClosing(FormClosingEventArgs e)
        {
            if (!allowExit && e.CloseReason == CloseReason.UserClosing)
            {
                e.Cancel = true;
                this.Hide();
                ShowBalloon("App is running in background. Right-click tray icon to exit.");
            }
            base.OnFormClosing(e);
        }
        
        private void ShowBalloon(string msg)
        {
            trayIcon.BalloonTipTitle = "Auto Task Killer";
            trayIcon.BalloonTipText = msg;
            trayIcon.ShowBalloonTip(3000);
        }

        private void LoadConfig()
        {
            try
            {
                if (File.Exists(configPath))
                {
                    string[] lines = File.ReadAllLines(configPath);
                    foreach (string line in lines)
                    {
                        string[] parts = line.Split('=');
                        if (parts.Length < 2) continue;
                        string key = parts[0].Trim();
                        string val = parts[1].Trim();

                        if (key == "Process") txtProcess.Text = val;
                        if (key == "Start") timeStart.Value = DateTime.Today.Add(TimeSpan.Parse(val));
                        if (key == "End") timeEnd.Value = DateTime.Today.Add(TimeSpan.Parse(val));
                        if (key == "Enabled") chkEnabled.Checked = bool.Parse(val);
                        if (key == "Startup") chkStartup.Checked = bool.Parse(val);
                    }
                }
            }
            catch { }
        }

        private void SaveConfig()
        {
            try
            {
                using (StreamWriter sw = new StreamWriter(configPath))
                {
                    sw.WriteLine(string.Format("Process={0}", txtProcess.Text));
                    sw.WriteLine(string.Format("Start={0}", timeStart.Value.TimeOfDay));
                    sw.WriteLine(string.Format("End={0}", timeEnd.Value.TimeOfDay));
                    sw.WriteLine(string.Format("Enabled={0}", chkEnabled.Checked));
                    sw.WriteLine(string.Format("Startup={0}", chkStartup.Checked));
                }
            }
            catch (Exception ex)
            {
                MessageBox.Show("Error saving config: " + ex.Message);
            }
        }

        private void SetStartup(bool enable)
        {
            try
            {
                using (RegistryKey key = Registry.CurrentUser.OpenSubKey("SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run", true))
                {
                    if (enable)
                        key.SetValue("AutoTaskKiller", Application.ExecutablePath);
                    else
                        key.DeleteValue("AutoTaskKiller", false);
                }
            }
            catch (Exception ex)
            {
                MessageBox.Show("Error setting startup: " + ex.Message);
            }
        }

        [STAThread]
        static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new MainForm());
        }
    }
}
