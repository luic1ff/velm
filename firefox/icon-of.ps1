# The icons which the windows of a program give to the taskbar, side by side.
param([int]$Id, [string]$Out)
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System; using System.Collections.Generic; using System.Runtime.InteropServices;
public static class Ico { delegate bool E(IntPtr h, IntPtr p);
  [DllImport("user32.dll")] static extern bool EnumWindows(E e, IntPtr p); [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h); [DllImport("user32.dll")] static extern int GetWindowTextLength(IntPtr h);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint p); [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr h, uint m, IntPtr w, IntPtr l); [DllImport("user32.dll")] static extern IntPtr GetClassLongPtr(IntPtr h, int i);
  public static List<IntPtr> Of(int id) { var l = new List<IntPtr>(); EnumWindows((h, p) => { uint q; GetWindowThreadProcessId(h, out q); if (q == id && IsWindowVisible(h) && GetWindowTextLength(h) > 0) { var i = SendMessage(h, 0x7F, (IntPtr)1, IntPtr.Zero); if (i == IntPtr.Zero) i = GetClassLongPtr(h, -14); if (i != IntPtr.Zero) l.Add(i); } return true; }, IntPtr.Zero); return l; } }
"@
$all = [Ico]::Of($Id); $b = New-Object Drawing.Bitmap 300, 60; $g = [Drawing.Graphics]::FromImage($b); $g.Clear([Drawing.Color]::White); $x = 10
foreach ($i in $all) { $g.DrawIcon([Drawing.Icon]::FromHandle($i), $x, 12); $x += 60 }; $g.Dispose(); $b.Save($Out); "$($all.Count)"