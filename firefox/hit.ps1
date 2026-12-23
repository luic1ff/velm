# Asks the window of one program what lies at these places of its client area (WM_NCHITTEST): 2 is the caption, 1 an ordinary place.
param([int]$Id, [string]$Points)
Add-Type @"
using System; using System.Runtime.InteropServices;
public static class H { public struct P { public int X, Y; }
delegate bool Each(IntPtr h, IntPtr p);
[DllImport("user32.dll")] static extern bool EnumWindows(Each e, IntPtr p);
[DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint id);
[DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
[DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr h, uint what);
[DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowTextLength(IntPtr h); // Windows adds small ones without a title
// Process.MainWindowHandle knows only the desktop on the screen, and checks run on a hidden one too (hidden.ps1).
public static IntPtr Of(uint id) { IntPtr found = IntPtr.Zero; EnumWindows((h, p) => { uint o; GetWindowThreadProcessId(h, out o); if (o != id || !IsWindowVisible(h) || GetWindow(h, 4) != IntPtr.Zero || GetWindowTextLength(h) == 0) return true; found = h; return false; }, IntPtr.Zero); return found; }
[DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
[DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr h, ref P p);
[DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr h, uint m, IntPtr w, IntPtr l); }
"@
[void][H]::SetProcessDPIAware()
$window = [H]::Of($Id)
$out = foreach ($pair in $Points.Split(';')) {
  $x, $y = $pair.Split(','); $p = New-Object H+P; $p.X = [int]$x; $p.Y = [int]$y
  [void][H]::ClientToScreen($window, [ref]$p)
  [H]::SendMessage($window, 0x84, [IntPtr]::Zero, [IntPtr]((($p.Y -band 0xffff) -shl 16) -bor ($p.X -band 0xffff)))
}
$out -join ' '
