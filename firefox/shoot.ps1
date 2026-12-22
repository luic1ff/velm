# Pictures of the windows of one program, popups included, and of nothing else on the screen.
param([int]$Id, [string]$Out)
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System; using System.Collections.Generic; using System.Runtime.InteropServices;
public static class W { public struct R { public int L,T,Rt,B; } public delegate bool F(IntPtr h, IntPtr p);
[DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
[DllImport("user32.dll")] public static extern bool EnumWindows(F f, IntPtr p);
[DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
[DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
[DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out R r);
[DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr dc, uint f);
public static List<IntPtr> Of(uint id) { var l = new List<IntPtr>(); EnumWindows((h, p) => { uint o; GetWindowThreadProcessId(h, out o); R r; GetWindowRect(h, out r); if (o == id && IsWindowVisible(h) && r.Rt - r.L > 40 && r.B - r.T > 40) l.Add(h); return true; }, IntPtr.Zero); l.Reverse(); return l; } }
"@
[void][W]::SetProcessDPIAware()
$list=[W]::Of($Id); $main=$null; $sheet=$null
foreach($h in $list){ $r=New-Object W+R; [void][W]::GetWindowRect($h,[ref]$r); $w=$r.Rt-$r.L; $t=$r.B-$r.T
  $b=New-Object Drawing.Bitmap $w,$t; $g=[Drawing.Graphics]::FromImage($b); $dc=$g.GetHdc(); [void][W]::PrintWindow($h,$dc,2); $g.ReleaseHdc($dc); $g.Dispose()
  if(-not $sheet){ $main=$r; $sheet=$b } else { $g=[Drawing.Graphics]::FromImage($sheet); $g.DrawImage($b,$r.L-$main.L,$r.T-$main.T,$w,$t); $g.Dispose(); $b.Dispose() } }
if($sheet){ $sheet.Save($Out) } else { exit 1 }