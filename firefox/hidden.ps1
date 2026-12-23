# Runs a check on a desktop of its own, which is never shown: real windows, but none of them on the screen, and no focus taken from a game.
# Everything the command starts stays there too, with a lower priority.
#   powershell -ExecutionPolicy Bypass -File firefox\hidden.ps1 node firefox\look.js C:\mozilla-source\velm
$code = @'
using System; using System.Runtime.InteropServices; using System.Text;
public static class Hidden {
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] struct Info { public int cb; public string a, desktop, title; public int x, y, w, h, cx, cy, fill, flags; public short show, c; public IntPtr d, input, output, error; }
  [StructLayout(LayoutKind.Sequential)] struct Made { public IntPtr process, thread; public int pid, tid; }
  [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)] static extern IntPtr CreateDesktop(string name, IntPtr device, IntPtr mode, int flags, uint access, IntPtr security);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)] static extern bool CreateProcess(string app, StringBuilder line, IntPtr p, IntPtr t, bool inherit, uint flags, IntPtr env, string dir, ref Info info, out Made made);
  [DllImport("kernel32.dll")] static extern IntPtr GetStdHandle(int n);
  [DllImport("kernel32.dll")] static extern bool SetHandleInformation(IntPtr h, int mask, int flags);
  [DllImport("kernel32.dll")] static extern uint WaitForSingleObject(IntPtr h, uint ms);
  [DllImport("kernel32.dll")] static extern bool GetExitCodeProcess(IntPtr h, out int code);
  public static int Run(string line, string dir) {
    IntPtr desk = CreateDesktop("VelmChecks", IntPtr.Zero, IntPtr.Zero, 0, 0x10000000, IntPtr.Zero);
    if (desk == IntPtr.Zero) throw new System.ComponentModel.Win32Exception();
    var info = new Info(); info.cb = Marshal.SizeOf(info); info.desktop = "WinSta0\\VelmChecks"; info.flags = 0x100;
    info.input = GetStdHandle(-10); info.output = GetStdHandle(-11); info.error = GetStdHandle(-12);
    foreach (IntPtr h in new[] { info.input, info.output, info.error }) SetHandleInformation(h, 1, 1);
    Made made;
    if (!CreateProcess(null, new StringBuilder(line), IntPtr.Zero, IntPtr.Zero, true, 0x08004000, IntPtr.Zero, dir, ref info, out made)) throw new System.ComponentModel.Win32Exception(); // no console, below normal
    WaitForSingleObject(made.process, 0xffffffff);
    int code; GetExitCodeProcess(made.process, out code); return code;
  }
}
'@
Add-Type -TypeDefinition $code
$line = ($args | ForEach-Object { '"' + ($_ -replace '"', '\"') + '"' }) -join ' '
exit [Hidden]::Run($line, (Get-Location).ProviderPath)
