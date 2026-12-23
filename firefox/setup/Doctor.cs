// For a Velm that hangs: writes down where its busy threads are, as addresses inside the files of the program, and nothing else.
// No addresses of sites, no names, no contents of memory. The text lies on the desktop, and the person sends it himself.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Management;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Velm: диагностика")]
[assembly: AssemblyProduct("Velm")]

static class Doctor
{
    [DllImport("kernel32.dll", SetLastError = true)] static extern IntPtr OpenProcess(uint access, bool inherit, int id);
    [DllImport("kernel32.dll", SetLastError = true)] static extern IntPtr OpenThread(uint access, bool inherit, int id);
    [DllImport("kernel32.dll")] static extern uint SuspendThread(IntPtr thread);
    [DllImport("kernel32.dll")] static extern uint ResumeThread(IntPtr thread);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr handle);
    [DllImport("kernel32.dll", SetLastError = true)] static extern bool GetThreadContext(IntPtr thread, IntPtr context);
    [DllImport("kernel32.dll")] static extern bool ReadProcessMemory(IntPtr process, IntPtr at, byte[] into, IntPtr size, out IntPtr read);
    [DllImport("kernel32.dll")] static extern int GetThreadDescription(IntPtr thread, out IntPtr text);
    [DllImport("dbghelp.dll", CharSet = CharSet.Unicode)] static extern bool SymInitializeW(IntPtr process, string path, bool all);
    [DllImport("dbghelp.dll")] static extern bool SymCleanup(IntPtr process);
    [DllImport("dbghelp.dll")] static extern uint SymSetOptions(uint options);
    [DllImport("dbghelp.dll")] static extern bool StackWalk64(uint machine, IntPtr process, IntPtr thread, IntPtr frame, IntPtr context, IntPtr read, Table table, Base moduleBase, IntPtr translate);
    delegate IntPtr Table(IntPtr process, ulong at);
    delegate ulong Base(IntPtr process, ulong at);
    [DllImport("dbghelp.dll")] static extern IntPtr SymFunctionTableAccess64(IntPtr process, ulong at);
    [DllImport("dbghelp.dll")] static extern ulong SymGetModuleBase64(IntPtr process, ulong at);

    struct Part { public ulong From, To; public string Name; }
    static readonly Table table = SymFunctionTableAccess64;
    static readonly Base moduleBase = SymGetModuleBase64;

    static string Where(List<Part> parts, ulong at)
    {
        foreach (Part p in parts) if (at >= p.From && at < p.To) return p.Name + "+" + (at - p.From).ToString("x");
        return "?"; // made while running: a script of the interface or of a page
    }

    static string Stack(IntPtr process, int id, List<Part> parts)
    {
        IntPtr thread = OpenThread(0x5A, false, id); // suspend, context, information
        if (thread == IntPtr.Zero) return "closed";
        IntPtr raw = Marshal.AllocHGlobal(1232 + 16 + 512), context = (IntPtr)(((long)raw + 15) & ~15L), frame = (IntPtr)((long)context + 1232);
        try
        {
            for (int i = 0; i < 1232 + 264; i += 4) Marshal.WriteInt32(context, i, 0);
            Marshal.WriteInt32(context, 0x30, 0x10000B); // control, integer, floating point
            if (SuspendThread(thread) == uint.MaxValue) return "closed";
            try
            {
                if (!GetThreadContext(thread, context)) return "no context";
                ulong ip = (ulong)Marshal.ReadInt64(context, 0xF8), sp = (ulong)Marshal.ReadInt64(context, 0x98), bp = (ulong)Marshal.ReadInt64(context, 0xA0);
                // STACKFRAME64: AddrPC, AddrReturn, AddrFrame, AddrStack; every address is 16 bytes, its kind (3: flat) at +12
                Marshal.WriteInt64(frame, 0, (long)ip); Marshal.WriteInt32(frame, 12, 3);
                Marshal.WriteInt64(frame, 32, (long)bp); Marshal.WriteInt32(frame, 44, 3);
                Marshal.WriteInt64(frame, 48, (long)sp); Marshal.WriteInt32(frame, 60, 3);
                var line = new List<string>();
                for (int n = 0; n < 90 && StackWalk64(0x8664, process, thread, frame, context, IntPtr.Zero, table, moduleBase, IntPtr.Zero); n++)
                {
                    ulong at = (ulong)Marshal.ReadInt64(frame, 0);
                    if (at == 0) break;
                    line.Add(Where(parts, at));
                }
                // Scripts cannot be walked through. What lies further on the stack is looked at one by one: only addresses inside the files are written down.
                if (line.Count < 12)
                {
                    var bytes = new byte[1 << 16]; IntPtr got;
                    int size = bytes.Length;
                    while (size > 512 && !ReadProcessMemory(process, (IntPtr)(long)sp, bytes, (IntPtr)size, out got)) size /= 2;
                    line.Add("| on the stack:");
                    for (int i = 0, n = 0; i + 8 <= size && n < 120; i += 8) { string w = Where(parts, BitConverter.ToUInt64(bytes, i)); if (w.StartsWith("xul.dll+") || w.StartsWith("user32") || w.StartsWith("ole32") || w.StartsWith("combase")) { line.Add(w); n++; } }
                }
                return string.Join(" ", line);
            }
            finally { ResumeThread(thread); }
        }
        finally { Marshal.FreeHGlobal(raw); CloseHandle(thread); }
    }

    static string Name(int id)
    {
        IntPtr thread = OpenThread(0x800, false, id), text;
        if (thread == IntPtr.Zero) return "";
        try { if (GetThreadDescription(thread, out text) < 0 || text == IntPtr.Zero) return ""; return Marshal.PtrToStringUni(text); } catch (EntryPointNotFoundException) { return ""; } finally { CloseHandle(thread); }
    }

    // Only the kind of a process is taken from its command line; the rest, folders with the name of the person too, stays out.
    static string Kind(string line)
    {
        if (line == null) return "?";
        if (line.IndexOf("-contentproc", StringComparison.Ordinal) < 0) return "MAIN";
        return line.Trim().Split(' ').Last();
    }

    static void Look(StringBuilder text)
    {
        using (RegistryKey key = Registry.LocalMachine.OpenSubKey(@"SOFTWARE\Microsoft\Windows NT\CurrentVersion"))
            text.AppendLine("Windows " + key.GetValue("CurrentBuild") + "." + key.GetValue("UBR") + " " + key.GetValue("DisplayVersion"));
        foreach (string q in new[] { "SELECT Name, DriverVersion FROM Win32_VideoController", "SELECT Name, NumberOfLogicalProcessors FROM Win32_Processor", "SELECT TotalVisibleMemorySize, FreePhysicalMemory FROM Win32_OperatingSystem" })
            try { using (var found = new ManagementObjectSearcher(q)) foreach (ManagementObject o in found.Get()) text.AppendLine(string.Join(", ", o.Properties.Cast<PropertyData>().Where(p => p.Name != "DeviceID" && p.Name != "CSName" && p.Name != "OSArchitecture").Select(p => p.Name + "=" + p.Value))); } catch (Exception e) { text.AppendLine(e.GetType().Name); }
        foreach (Screen s in Screen.AllScreens) text.AppendLine("Screen " + s.Bounds + (s.Primary ? " main" : ""));

        var all = new List<Process>();
        var kinds = new Dictionary<int, string>();
        using (var found = new ManagementObjectSearcher("SELECT ProcessId, CommandLine FROM Win32_Process WHERE Name = 'velm.exe'"))
            foreach (ManagementObject o in found.Get()) try { int id = (int)(uint)o["ProcessId"]; kinds[id] = Kind(o["CommandLine"] as string); all.Add(Process.GetProcessById(id)); } catch (Exception) { }
        text.AppendLine("Processes of Velm: " + all.Count);
        if (all.Count == 0) return;
        Process busy = null; double most = -1;
        var before = all.ToDictionary(p => p.Id, p => { try { return p.TotalProcessorTime.TotalMilliseconds; } catch { return 0; } });
        var memory = all.ToDictionary(p => p.Id, p => { try { return p.PrivateMemorySize64; } catch { return 0; } });
        Thread.Sleep(3000);
        foreach (Process p in all) try
            {
                p.Refresh();
                double ms = (p.TotalProcessorTime.TotalMilliseconds - before[p.Id]) / 3000 * 100;
                text.AppendLine(string.Format("{0} {1}: {2} MB ({3:+0;-0;0} MB in 3 s), {4:0}% of a core, {5} threads, {6} handles, window {7}, answers {8}, runs {9:0} s", p.Id, kinds[p.Id], p.PrivateMemorySize64 >> 20, (p.PrivateMemorySize64 - memory[p.Id]) / 1048576.0, ms, p.Threads.Count, p.HandleCount, p.MainWindowHandle != IntPtr.Zero, p.Responding, (DateTime.Now - p.StartTime).TotalSeconds));
                if (ms > most) { most = ms; busy = p; }
            }
            catch (Exception e) { text.AppendLine(p.Id + " " + e.GetType().Name); }
        Process main = all.FirstOrDefault(p => kinds[p.Id] == "MAIN");
        foreach (Process p in new[] { main, busy }.Where(p => p != null).Distinct()) try { Threads(text, p, kinds[p.Id]); } catch (Exception e) { text.AppendLine(p.Id + " " + e.Message); }
    }

    static void Threads(StringBuilder text, Process p, string kind)
    {
        text.AppendLine().AppendLine("== " + p.Id + " " + kind);
        var parts = p.Modules.Cast<ProcessModule>().Select(m => new Part { From = (ulong)(long)m.BaseAddress, To = (ulong)(long)m.BaseAddress + (ulong)m.ModuleMemorySize, Name = m.ModuleName }).ToList();
        foreach (ProcessModule m in p.Modules) if (m.ModuleName == "xul.dll" || m.ModuleName == "velm.exe") text.AppendLine(m.ModuleName + " " + m.FileVersionInfo.FileVersion + " " + m.ModuleMemorySize);
        // Files that do not come from Windows or Velm: an antivirus or an overlay may be a part of the trouble. Only their names.
        string home = Path.GetDirectoryName(p.MainModule.FileName), windows = Environment.GetFolderPath(Environment.SpecialFolder.Windows);
        text.AppendLine("Others inside: " + string.Join(", ", p.Modules.Cast<ProcessModule>().Where(m => !m.FileName.StartsWith(home, StringComparison.OrdinalIgnoreCase) && !m.FileName.StartsWith(windows, StringComparison.OrdinalIgnoreCase)).Select(m => m.ModuleName)));
        IntPtr process = OpenProcess(0x410, false, p.Id); // read, information
        if (process == IntPtr.Zero) { text.AppendLine("closed"); return; }
        SymSetOptions(0x4 | 0x200); // symbols only when needed, no questions on the screen
        SymInitializeW(process, Path.GetTempPath(), true);
        try
        {
            var first = p.Threads.Cast<ProcessThread>().ToDictionary(t => t.Id, t => { try { return t.TotalProcessorTime.TotalMilliseconds; } catch { return 0; } });
            int oldest = p.Threads.Cast<ProcessThread>().OrderBy(t => { try { return t.StartTime; } catch { return DateTime.MaxValue; } }).First().Id;
            Thread.Sleep(1500);
            p.Refresh();
            var now = new Dictionary<int, double>();
            foreach (ProcessThread t in p.Threads) try { double was; now[t.Id] = t.TotalProcessorTime.TotalMilliseconds - (first.TryGetValue(t.Id, out was) ? was : 0); } catch { }
            foreach (int id in new[] { oldest }.Concat(now.OrderByDescending(t => t.Value).Where(t => t.Value > 40).Select(t => t.Key).Take(4)).Distinct())
            {
                text.AppendLine().AppendLine(string.Format("-- thread {0} {1}{2}: {3:0}% of a core", id, Name(id), id == oldest ? " (first)" : "", now.ContainsKey(id) ? now[id] / 15 : 0));
                var seen = new Dictionary<string, int>();
                for (int i = 0; i < 25; i++) { string s = Stack(process, id, parts); int n; seen[s] = seen.TryGetValue(s, out n) ? n + 1 : 1; Thread.Sleep(40); }
                foreach (var s in seen.OrderByDescending(s => s.Value).Take(10)) text.AppendLine(s.Value + "x " + s.Key);
            }
        }
        finally { SymCleanup(process); CloseHandle(process); }
    }

    [STAThread]
    static int Main(string[] args)
    {
        var text = new StringBuilder("Velm: диагностика, " + DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + "\r\n");
        try { Look(text); } catch (Exception e) { text.AppendLine(e.ToString()); }
        string file = args.Length > 0 ? args[0] : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "velm-diagnostics.txt");
        File.WriteAllText(file, text.ToString(), new UTF8Encoding(true));
        if (args.Length == 0) MessageBox.Show("Готово. На рабочем столе появился файл velm-diagnostics.txt, отправьте его автору Velm.\n\nВ нём нет ни сайтов, ни паролей, ни имён: только версия Windows, видеокарта и места внутри программы.", "Velm");
        return 0;
    }
}
