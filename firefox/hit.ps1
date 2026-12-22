# Asks the window of one program what lies at these places of its client area (WM_NCHITTEST): 2 is the caption, 1 an ordinary place.
param([int]$Id, [string]$Points)
Add-Type @"
using System; using System.Runtime.InteropServices;
public static class H { public struct P { public int X, Y; }
[DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
[DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr h, ref P p);
[DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr h, uint m, IntPtr w, IntPtr l); }
"@
[void][H]::SetProcessDPIAware()
$window = (Get-Process -Id $Id).MainWindowHandle
$out = foreach ($pair in $Points.Split(';')) {
  $x, $y = $pair.Split(','); $p = New-Object H+P; $p.X = [int]$x; $p.Y = [int]$y
  [void][H]::ClientToScreen($window, [ref]$p)
  [H]::SendMessage($window, 0x84, [IntPtr]::Zero, [IntPtr]((($p.Y -band 0xffff) -shl 16) -bor ($p.X -band 0xffff)))
}
$out -join ' '
