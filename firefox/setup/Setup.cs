// The installer of Velm, and with UNINSTALL its remover. For one person, without administrator rights:
//   <root>\program     the browser          <root>\Velm.exe   opens it
//   <root>\profile     the person's data    <root>\Velm.cmd   the updater opens it with this
// /S  no window    /D=path  another folder (last in the line)    /N  no shortcuts and no entry in Windows (for checks)    /C  with /S: closes an open Velm
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Globalization;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyProduct("Velm")]
#if UNINSTALL
[assembly: AssemblyTitle("Velm: удаление")]
#else
[assembly: AssemblyTitle("Velm: установка")]
#endif

static class Words
{
    static readonly string lang = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName;
    static readonly Dictionary<string, string[]> all = new Dictionary<string, string[]>
    {
        { "Быстрый и спокойный браузер", new[] { "Швидкий і спокійний браузер", "A fast and calm browser" } },
        { "Установить", new[] { "Встановити", "Install" } },
        { "Значок на рабочем столе", new[] { "Значок на робочому столі", "Desktop icon" } },
        { "Устанавливаю…", new[] { "Встановлюю…", "Installing…" } },
        { "Готово", new[] { "Готово", "Done" } },
        { "Открыть Velm", new[] { "Відкрити Velm", "Open Velm" } },
        { "Velm сейчас открыт. Закрыть его и продолжить? Вкладки сохранятся.", new[] { "Velm зараз відкрито. Закрити його й продовжити? Вкладки збережуться.", "Velm is open. Close it and go on? Your tabs will be kept." } },
        { "Velm сейчас открыт. Закрыть его и продолжить?", new[] { "Velm зараз відкрито. Закрити його й продовжити?", "Velm is open. Close it and go on?" } },
        { "Velm не закрывается. Перезагрузите компьютер и запустите установку ещё раз.", new[] { "Velm не закривається. Перезавантажте комп’ютер і запустіть встановлення ще раз.", "Velm does not close. Restart the computer and run this again." } },
        { "Закрываю Velm…", new[] { "Закриваю Velm…", "Closing Velm…" } },
        { "Не получилось: ", new[] { "Не вийшло: ", "It did not work: " } },
        { "Для установки нужно около 700 МБ свободного места.", new[] { "Для встановлення потрібно близько 700 МБ вільного місця.", "About 700 MB of free space is needed." } },
        { "Нужна 64-битная Windows 10 или новее.", new[] { "Потрібна 64-бітна Windows 10 або новіша.", "64-bit Windows 10 or newer is needed." } },
        { "Удалить Velm?", new[] { "Видалити Velm?", "Remove Velm?" } },
        { "Удалить", new[] { "Видалити", "Remove" } },
        { "И мои данные: закладки, пароли, историю", new[] { "І мої дані: закладки, паролі, історію", "Also my data: bookmarks, passwords, history" } },
        { "Удаляю…", new[] { "Видаляю…", "Removing…" } },
        { "Velm удалён", new[] { "Velm видалено", "Velm is removed" } },
        { "Закрыть", new[] { "Закрити", "Close" } },
    };
    public static string Say(string text)
    {
        if (lang == "ru" || lang == "be" || lang == "kk") return text;
        string[] others;
        return all.TryGetValue(text, out others) ? others[lang == "uk" ? 0 : 1] : text;
    }
}

static class Work
{
    public const string ID = "Velm.Browser"; // the windows of Velm carry the same name, so Windows keeps them together with the shortcut
    const string ENTRY = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\Velm";
    public static string Root = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Velm");
    public static bool Quiet, Bare, Shut;
    static bool closed;
    static readonly Stopwatch since = Stopwatch.StartNew();

    static string Link(Environment.SpecialFolder where) { return Path.Combine(Environment.GetFolderPath(where), "Velm.lnk"); }

    // The programs of this Velm, also one that hangs without a window. The first builds were called firefox.exe; the Firefox of the person lies elsewhere and is not meant.
    static List<Process> Open()
    {
        var found = new List<Process>();
        string inside = Path.Combine(Root, "program");
        foreach (string name in new[] { "velm", "firefox" })
            foreach (Process p in Process.GetProcessesByName(name))
                try { if (p.MainModule.FileName.StartsWith(inside, StringComparison.OrdinalIgnoreCase)) found.Add(p); } catch { /* belongs to somebody else, or has just gone */ }
        return found;
    }
    public static void Begin() { since.Start(); }
    public static bool Running() { return Open().Count > 0; }

    // As Windows itself does before an update: the program is asked to save everything and leave, all windows at once. One that hangs is ended; its tabs come back as after a power cut.
    public static void Close()
    {
        closed = Running();
        // Windows would wait half a minute for a program that hangs, and it has nothing more to save.
        if (Hangs()) foreach (Process p in Open()) try { p.Kill(); } catch { }
        // The engine writes down new tabs every 15 seconds. Closed earlier, it would lose those opened just before the installer.
        while (since.ElapsedMilliseconds < 17000 && Running()) Thread.Sleep(200);
        var files = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (Process p in Open()) try { files.Add(p.MainModule.FileName); } catch { }
        uint session;
        if (files.Count > 0 && RmStartSession(out session, 0, new StringBuilder(Guid.NewGuid().ToString("N"), 64)) == 0)
            try { var list = new string[files.Count]; files.CopyTo(list); if (RmRegisterResources(session, (uint)list.Length, list, 0, null, 0, null) == 0) RmShutdown(session, 1, null); } finally { RmEndSession(session); }
        for (int i = 0; i < 40; i++)
        {
            List<Process> left = Open();
            if (left.Count == 0) return;
            if (i > 8) foreach (Process p in left) try { p.Kill(); } catch { }
            Thread.Sleep(250);
        }
        throw new Exception(Words.Say("Velm не закрывается. Перезагрузите компьютер и запустите установку ещё раз."));
    }
    static bool Hangs()
    {
        var ours = new HashSet<uint>();
        foreach (Process p in Open()) ours.Add((uint)p.Id);
        IntPtr window = IntPtr.Zero, answer;
        EnumWindows((h, x) => { uint id; GetWindowThreadProcessId(h, out id); if (!ours.Contains(id) || !IsWindowVisible(h)) return true; window = h; return false; }, IntPtr.Zero);
        return window != IntPtr.Zero && SendMessageTimeout(window, 0, IntPtr.Zero, IntPtr.Zero, 0, 8000, out answer) == IntPtr.Zero;
    }
    delegate bool Each(IntPtr window, IntPtr x);
    [DllImport("user32.dll")] static extern bool EnumWindows(Each each, IntPtr x);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr window);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr window, out uint id);
    [DllImport("user32.dll")] static extern IntPtr SendMessageTimeout(IntPtr window, uint message, IntPtr a, IntPtr b, uint how, uint wait, out IntPtr answer);
    [DllImport("rstrtmgr.dll", CharSet = CharSet.Unicode)] static extern int RmStartSession(out uint session, int flags, StringBuilder key);
    [DllImport("rstrtmgr.dll", CharSet = CharSet.Unicode)] static extern int RmRegisterResources(uint session, uint files, string[] names, uint programs, IntPtr[] list, uint services, string[] others);
    [DllImport("rstrtmgr.dll")] static extern int RmShutdown(uint session, uint flags, IntPtr[] status);
    [DllImport("rstrtmgr.dll")] static extern int RmEndSession(uint session);

    static void Gone(string folder)
    {
        for (int i = 0; Directory.Exists(folder); i++)
            try { Directory.Delete(folder, true); } catch (Exception) { if (i == 20) throw; Thread.Sleep(250); } // an antivirus may still be looking at it
    }

    // A folder just written is sometimes held for a moment, too.
    static void Move(string from, string to)
    {
        for (int i = 0; ; i++)
            try { Directory.Move(from, to); return; } catch (IOException) { if (i == 40) throw; Thread.Sleep(250); }
    }

#if !UNINSTALL
    public static void Install(bool desktop, Action<int> tell)
    {
        if (!Environment.Is64BitOperatingSystem || Environment.OSVersion.Version.Major < 10) throw new Exception(Words.Say("Нужна 64-битная Windows 10 или новее."));
        Directory.CreateDirectory(Root);
        if (new DriveInfo(Path.GetPathRoot(Path.GetFullPath(Root))).AvailableFreeSpace < 700L << 20) throw new Exception(Words.Say("Для установки нужно около 700 МБ свободного места."));
        string program = Path.Combine(Root, "program"), fresh = Path.Combine(Root, "program-fresh"), old = Path.Combine(Root, "program-old");
        Gone(fresh);
        // An update that was waiting is older than this. Its helper goes first, or it would still change the folders.
        File.Delete(Path.Combine(Root, "velm-update.cmd"));
        Gone(Path.Combine(Root, "program-next"));
        Gone(Path.Combine(Root, "program-part"));
        try
        {
            using (Stream box = Assembly.GetExecutingAssembly().GetManifestResourceStream("program.zip"))
            using (var zip = new ZipArchive(box, ZipArchiveMode.Read))
            {
                string inside = Path.GetFullPath(fresh) + "\\";
                long whole = 0, done = 0;
                foreach (ZipArchiveEntry e in zip.Entries) whole += e.Length;
                var part = new byte[1 << 20];
                foreach (ZipArchiveEntry e in zip.Entries)
                {
                    string to = Path.GetFullPath(Path.Combine(fresh, e.FullName));
                    if (!to.StartsWith(inside, StringComparison.OrdinalIgnoreCase)) throw new InvalidDataException(e.FullName);
                    Directory.CreateDirectory(Path.GetDirectoryName(to));
                    using (Stream from = e.Open())
                    using (FileStream file = File.Create(to))
                        for (int n; (n = from.Read(part, 0, part.Length)) > 0; ) { file.Write(part, 0, n); done += n; tell((int)(done * 100 / whole)); }
                    if (new FileInfo(to).Length != e.Length) throw new InvalidDataException(e.FullName);
                }
            }
            // The old program goes only when the new one is whole.
            Gone(old);
            if (Directory.Exists(program)) Move(program, old);
            try { Move(fresh, program); } catch { if (Directory.Exists(old) && !Directory.Exists(program)) Move(old, program); throw; }
        }
        catch { try { Gone(fresh); } catch { } throw; }
        try { Gone(old); } catch { /* next time */ }
        foreach (string name in new[] { "Velm.exe", "Uninstall.exe" })
            using (Stream from = Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
            using (FileStream file = File.Create(Path.Combine(Root, name))) from.CopyTo(file);
        // Whichever way Velm is opened next. Velm.exe looks once more, and it notes down that it is done.
        Tidy.Profile(Root, false);
        if (closed) Tidy.TabsOnce(Root); // promised, also to those who always start with a clean tab
        File.WriteAllText(Path.Combine(Root, "Velm.cmd"), "@echo off\r\nstart \"\" \"%~dp0Velm.exe\"\r\n");
        if (Bare) return;
        Browser.Tell(Root);
        Shortcut(Link(Environment.SpecialFolder.Programs));
        if (desktop) Shortcut(Link(Environment.SpecialFolder.DesktopDirectory));
        using (RegistryKey key = Registry.CurrentUser.CreateSubKey(ENTRY))
        {
            string remover = "\"" + Path.Combine(Root, "Uninstall.exe") + "\"";
            key.SetValue("DisplayName", "Velm");
            key.SetValue("DisplayIcon", Path.Combine(Root, "Velm.exe"));
            key.SetValue("DisplayVersion", Application.ProductVersion);
            key.SetValue("Publisher", "Velm");
            key.SetValue("InstallLocation", Root);
            key.SetValue("UninstallString", remover);
            key.SetValue("QuietUninstallString", remover + " /S");
            key.SetValue("EstimatedSize", 300 * 1024, RegistryValueKind.DWord);
            key.SetValue("NoModify", 1, RegistryValueKind.DWord);
            key.SetValue("NoRepair", 1, RegistryValueKind.DWord);
        }
    }

    // Velm stays where it was: two of them side by side would each have their own bookmarks.
    public static void Find()
    {
        using (RegistryKey key = Registry.CurrentUser.OpenSubKey(ENTRY))
        {
            string was = key == null ? null : key.GetValue("InstallLocation") as string;
            if (!string.IsNullOrEmpty(was) && Directory.Exists(Path.Combine(was, "program"))) Root = was.TrimEnd('\\');
        }
    }

    static void Shortcut(string where)
    {
        var link = (IShellLinkW)new ShellLink();
        link.SetPath(Path.Combine(Root, "Velm.exe"));
        link.SetWorkingDirectory(Root);
        link.SetIconLocation(Path.Combine(Root, "Velm.exe"), 0);
        var store = (IPropertyStore)link;
        var name = new PropertyKey { Set = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"), Id = 5 }; // System.AppUserModel.ID
        var value = new PropVariant { Kind = 31, Text = Marshal.StringToCoTaskMemUni(ID) };
        try { store.SetValue(ref name, ref value); store.Commit(); } finally { Marshal.FreeCoTaskMem(value.Text); }
        ((IPersistFile)link).Save(where, true);
    }

    [ComImport, Guid("00021401-0000-0000-C000-000000000046")] class ShellLink { }
    [ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("000214F9-0000-0000-C000-000000000046")]
    interface IShellLinkW
    {
        void GetPath([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder file, int size, IntPtr data, uint flags);
        void GetIDList(out IntPtr list);
        void SetIDList(IntPtr list);
        void GetDescription([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder name, int size);
        void SetDescription([MarshalAs(UnmanagedType.LPWStr)] string name);
        void GetWorkingDirectory([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder dir, int size);
        void SetWorkingDirectory([MarshalAs(UnmanagedType.LPWStr)] string dir);
        void GetArguments([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder args, int size);
        void SetArguments([MarshalAs(UnmanagedType.LPWStr)] string args);
        void GetHotkey(out short key);
        void SetHotkey(short key);
        void GetShowCmd(out int show);
        void SetShowCmd(int show);
        void GetIconLocation([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder path, int size, out int index);
        void SetIconLocation([MarshalAs(UnmanagedType.LPWStr)] string path, int index);
        void SetRelativePath([MarshalAs(UnmanagedType.LPWStr)] string path, uint reserved);
        void Resolve(IntPtr window, uint flags);
        void SetPath([MarshalAs(UnmanagedType.LPWStr)] string file);
    }
    [ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("0000010b-0000-0000-C000-000000000046")]
    interface IPersistFile
    {
        void GetClassID(out Guid id);
        [PreserveSig] int IsDirty();
        void Load([MarshalAs(UnmanagedType.LPWStr)] string file, uint mode);
        void Save([MarshalAs(UnmanagedType.LPWStr)] string file, [MarshalAs(UnmanagedType.Bool)] bool remember);
        void SaveCompleted([MarshalAs(UnmanagedType.LPWStr)] string file);
        void GetCurFile([MarshalAs(UnmanagedType.LPWStr)] out string file);
    }
    [ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99")]
    interface IPropertyStore
    {
        void GetCount(out uint count);
        void GetAt(uint at, out PropertyKey key);
        void GetValue(ref PropertyKey key, out PropVariant value);
        void SetValue(ref PropertyKey key, ref PropVariant value);
        void Commit();
    }
    [StructLayout(LayoutKind.Sequential, Pack = 4)] struct PropertyKey { public Guid Set; public uint Id; }
    [StructLayout(LayoutKind.Sequential)] struct PropVariant { public ushort Kind; public ushort A, B, C; public IntPtr Text; public IntPtr More; }
#else
    // Only what the installer and the updater have put here, by name. The folder itself goes when nothing else is in it.
    public static void Remove(bool data)
    {
        if (!File.Exists(Path.Combine(Root, "program", "velm.json")) && !File.Exists(Path.Combine(Root, "program", "velm.exe")) && !File.Exists(Path.Combine(Root, "program", "firefox.exe"))) throw new Exception(Root);
        foreach (string name in new[] { "program", "program-old", "program-next", "program-part", "program-fresh" }) Gone(Path.Combine(Root, name));
        if (data) Gone(Path.Combine(Root, "profile"));
        foreach (string name in new[] { "Velm.exe", "Velm.cmd", "velm-update.cmd", "Uninstall.exe" }) File.Delete(Path.Combine(Root, name));
        if (Directory.GetFileSystemEntries(Root).Length == 0) Directory.Delete(Root);
        if (Bare) return;
        File.Delete(Link(Environment.SpecialFolder.Programs));
        File.Delete(Link(Environment.SpecialFolder.DesktopDirectory));
        Registry.CurrentUser.DeleteSubKeyTree(ENTRY, false);
        Browser.Forget();
    }
#endif
}

class Pill : Button
{
    public Pill() { FlatStyle = FlatStyle.Flat; FlatAppearance.BorderSize = 0; BackColor = Color.FromArgb(43, 84, 96); ForeColor = Color.White; Cursor = Cursors.Hand; }
    protected override void OnPaint(PaintEventArgs e)
    {
        Graphics g = e.Graphics;
        g.Clear(Parent.BackColor);
        g.SmoothingMode = SmoothingMode.AntiAlias;
        int d = Height / 2;
        using (var path = new GraphicsPath())
        using (var fill = new SolidBrush(ClientRectangle.Contains(PointToClient(MousePosition)) ? ControlPaint.Dark(BackColor, .02f) : BackColor))
        {
            path.AddArc(0, 0, d, d, 180, 90); path.AddArc(Width - d - 1, 0, d, d, 270, 90); path.AddArc(Width - d - 1, Height - d - 1, d, d, 0, 90); path.AddArc(0, Height - d - 1, d, d, 90, 90);
            path.CloseFigure();
            g.FillPath(fill, path);
        }
        TextRenderer.DrawText(g, Text, Font, ClientRectangle, ForeColor, TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter);
        if (Focused && ShowFocusCues) ControlPaint.DrawFocusRectangle(g, Rectangle.Inflate(ClientRectangle, -5, -5));
    }
    protected override void OnMouseEnter(EventArgs e) { base.OnMouseEnter(e); Invalidate(); }
    protected override void OnMouseLeave(EventArgs e) { base.OnMouseLeave(e); Invalidate(); }
}

class Bar : Control
{
    int part;
    public int Part { get { return part; } set { if (part != value) { part = value; Invalidate(); } } }
    public Bar() { DoubleBuffered = true; }
    protected override void OnPaint(PaintEventArgs e)
    {
        e.Graphics.SmoothingMode = SmoothingMode.AntiAlias;
        using (var back = new Pen(Color.FromArgb(207, 219, 222), Height - 1) { StartCap = LineCap.Round, EndCap = LineCap.Round })
        using (var front = new Pen(Color.FromArgb(43, 84, 96), Height - 1) { StartCap = LineCap.Round, EndCap = LineCap.Round })
        {
            float y = Height / 2f, from = Height / 2f, to = Width - Height / 2f - 1;
            e.Graphics.DrawLine(back, from, y, to, y);
            if (part > 0) e.Graphics.DrawLine(front, from, y, from + (to - from) * part / 100f + .1f, y);
        }
    }
}

class Window : Form
{
    readonly Label line = new Label(), title = new Label();
    readonly CheckBox tick = new CheckBox();
    readonly Pill go = new Pill();
    readonly Bar bar = new Bar();
    bool working, done;

    public Window()
    {
        AutoScaleDimensions = new SizeF(96, 96);
        AutoScaleMode = AutoScaleMode.Dpi;
        Text = "Velm " + Application.ProductVersion;
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        ClientSize = new Size(420, 380);
        FormBorderStyle = FormBorderStyle.FixedSingle;
        MaximizeBox = false;
        StartPosition = FormStartPosition.CenterScreen;
        BackColor = Color.FromArgb(232, 240, 242);
        ForeColor = Color.FromArgb(24, 38, 43);
        Font = new Font("Segoe UI", 10);
        var logo = new PictureBox { Image = Image.FromStream(Assembly.GetExecutingAssembly().GetManifestResourceStream("logo.png")), SizeMode = PictureBoxSizeMode.Zoom, Bounds = new Rectangle(162, 38, 96, 96) };
        title.SetBounds(10, 144, 400, 48);
        title.Font = new Font("Segoe UI Semibold", 22);
        title.TextAlign = line.TextAlign = ContentAlignment.MiddleCenter;
        line.SetBounds(20, 194, 380, 46);
        bar.SetBounds(70, 262, 280, 8);
        bar.Visible = false;
        tick.AutoSize = true;
        tick.Location = new Point(110, 252);
        go.SetBounds(110, 296, 200, 46);
        go.Font = new Font("Segoe UI Semibold", 11);
#if UNINSTALL
        title.Text = Words.Say("Удалить Velm?");
        tick.Text = Words.Say("И мои данные: закладки, пароли, историю");
        go.Text = Words.Say("Удалить");
#else
        title.Text = "Velm";
        line.Text = Words.Say("Быстрый и спокойный браузер") + "\n" + Application.ProductVersion;
        tick.Text = Words.Say("Значок на рабочем столе");
        tick.Checked = true;
        go.Text = Words.Say("Установить");
#endif
        go.Click += delegate { Next(); };
        AcceptButton = go;
        Controls.AddRange(new Control[] { logo, title, line, bar, tick, go });
        tick.Left = (ClientSize.Width - tick.Width) / 2;
        FormClosing += (s, e) => { if (working) e.Cancel = true; };
    }

    void Next()
    {
        if (done)
        {
#if !UNINSTALL
            Process.Start(new ProcessStartInfo(Path.Combine(Work.Root, "Velm.exe")) { UseShellExecute = false });
#endif
            Close();
            return;
        }
        bool open = Work.Running();
#if UNINSTALL
        string ask = Words.Say("Velm сейчас открыт. Закрыть его и продолжить?");
#else
        string ask = Words.Say("Velm сейчас открыт. Закрыть его и продолжить? Вкладки сохранятся.");
#endif
        if (open && MessageBox.Show(this, ask, "Velm", MessageBoxButtons.OKCancel) != DialogResult.OK) return;
        working = true;
        bool ticked = tick.Checked;
        go.Visible = tick.Visible = false;
        bar.Part = 0;
        bar.Visible = true;
#if UNINSTALL
        bar.Visible = false;
#endif
#if UNINSTALL
        string doing = Words.Say("Удаляю…");
#else
        string doing = Words.Say("Устанавливаю…");
#endif
        line.Text = open ? Words.Say("Закрываю Velm…") : doing;
        var thread = new Thread(() =>
        {
            Exception wrong = null;
            try
            {
                if (open) { Work.Close(); BeginInvoke((Action)(() => line.Text = doing)); }
#if UNINSTALL
                Work.Remove(ticked);
#else
                Work.Install(ticked, part => BeginInvoke((Action)(() => bar.Part = part)));
#endif
            }
            catch (Exception error) { wrong = error; }
            BeginInvoke((Action)(() => End(wrong)));
        });
        thread.SetApartmentState(ApartmentState.STA);
        thread.Start();
    }

    void End(Exception wrong)
    {
        working = false;
        bar.Visible = false;
        go.Visible = true;
        if (wrong != null) { tick.Visible = true; line.Text = Words.Say("Не получилось: ") + wrong.Message; return; }
        done = true;
#if UNINSTALL
        title.Text = Words.Say("Velm удалён");
        line.Text = "";
        go.Text = Words.Say("Закрыть");
#else
        title.Text = Words.Say("Готово");
        line.Text = "";
        go.Text = Words.Say("Открыть Velm");
#endif
        go.Focus();
    }
}

static class Start
{
    [STAThread]
    static int Main(string[] args)
    {
        Work.Begin();
        bool moved = false, place = false;
        foreach (string arg in args)
        {
            if (arg == "/S") Work.Quiet = true;
            else if (arg == "/N") Work.Bare = true;
            else if (arg == "/C") Work.Shut = true;
            else if (arg == "/moved") moved = true;
            else if (arg.StartsWith("/D=")) { Work.Root = Path.GetFullPath(arg.Substring(3)).TrimEnd('\\'); place = true; }
        }
#if UNINSTALL
        if (!moved)
        {
            // A program cannot remove itself: its copy does the work.
            string here = Assembly.GetExecutingAssembly().Location, copy = Path.Combine(Path.GetTempPath(), "velm-uninstall-" + Guid.NewGuid().ToString("N") + ".exe");
            File.Copy(here, copy);
            Process next = Process.Start(new ProcessStartInfo(copy, "/moved " + (Work.Quiet ? "/S " : "") + (Work.Bare ? "/N " : "") + "\"/D=" + Path.GetDirectoryName(here) + "\"") { UseShellExecute = false, WorkingDirectory = Path.GetTempPath() });
            return 0;
        }
        Thread.Sleep(300);
#else
        if (!place && !Work.Bare) try { Work.Find(); } catch { } // the usual place then
#endif
        if (Work.Quiet)
        {
            if (!Work.Shut && Work.Running()) return 2;
            try
            {
                if (Work.Shut) Work.Close();
#if UNINSTALL
                Work.Remove(false);
#else
                Work.Install(true, part => { });
#endif
                return 0;
            }
            catch (Exception error) { Console.Error.WriteLine(error); return 1; }
        }
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new Window());
        return 0;
    }
}
