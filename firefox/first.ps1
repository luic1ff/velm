# What is on the screen while Velm starts: every window of the started program about 30 times a second.
#   firefox\first.ps1 -Profile_ <folder> -Out <folder> [-Purge]
param([string]$Source = 'C:\mozilla-source\velm', [Parameter(Mandatory)][string]$Profile_, [Parameter(Mandatory)][string]$Out, [switch]$Purge, [int]$Seconds = 9)
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing @"
using System; using System.Collections.Generic; using System.Drawing; using System.Runtime.InteropServices; using System.Text;
public static class First {
  delegate bool Each(IntPtr h, IntPtr p);
  [DllImport("user32.dll")] static extern bool EnumWindows(Each e, IntPtr p);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out R r);
  [DllImport("user32.dll")] static extern bool PrintWindow(IntPtr h, IntPtr dc, uint f);
  [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h, int a, out int v, int n);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  public struct R { public int L, T, Rt, B; }
  public class W { public IntPtr H; public uint Pid; public string Class; public int Wd, Ht; }
  public static List<W> All() { var l = new List<W>(); EnumWindows((h, p) => { int c = 0; DwmGetWindowAttribute(h, 14, out c, 4); R r; if (IsWindowVisible(h) && c == 0 && GetWindowRect(h, out r) && r.Rt - r.L > 200 && r.B - r.T > 150) { uint pid; GetWindowThreadProcessId(h, out pid); var s = new StringBuilder(99); GetClassName(h, s, 99); l.Add(new W { H = h, Pid = pid, Class = s.ToString(), Wd = r.Rt - r.L, Ht = r.B - r.T }); } return true; }, IntPtr.Zero); return l; }
  public static Bitmap Shot(W w) { var b = new Bitmap(w.Wd, w.Ht); using (var g = Graphics.FromImage(b)) { var dc = g.GetHdc(); PrintWindow(w.H, dc, 2); g.ReleaseHdc(dc); } return b; }
}
"@
[void][First]::SetProcessDPIAware(); [void][IO.Directory]::CreateDirectory($Out)
$exe = "$Source\obj-velm\dist\bin\firefox.exe"; $before = @(Get-Process firefox -ErrorAction SilentlyContinue | % Id)
$list = @('-no-remote', '-profile', "`"$Profile_`""); if ($Purge) { $list += '-purgecaches' }
$clock = [Diagnostics.Stopwatch]::StartNew(); $main = Start-Process $exe -ArgumentList $list -PassThru; $seen = @{}; $mine = @{}; $shots = @()
while ($clock.Elapsed.TotalSeconds -lt $Seconds -and $shots.Count -lt 24) {
  foreach ($w in [First]::All()) {
    if ($before -contains [int]$w.Pid) { continue }
    if (-not $mine.ContainsKey($w.Pid)) { $p = Get-Process -Id $w.Pid -ErrorAction SilentlyContinue; $mine[$w.Pid] = $p -and $p.Path -eq $exe }
    if (-not $mine[$w.Pid]) { continue }
    $shots += [pscustomobject]@{ At = [int]$clock.ElapsedMilliseconds; Class = $w.Class; Pid_ = $w.Pid; Size = "$($w.Wd)x$($w.Ht)"; Image = [First]::Shot($w) }
  }
  Start-Sleep -Milliseconds 25
}
$shots | % { "$($_.At) мс  $($_.Class)  $($_.Size)" }
$i = 0; foreach ($s in $shots) { $small = New-Object Drawing.Bitmap $s.Image, 420, 270; $small.Save("$Out\$('{0:d2}' -f $i)-$($s.At).png"); $small.Dispose(); $s.Image.Dispose(); $i++ }
foreach ($id in ($shots.Pid_ | Select-Object -Unique)) { $p = Get-Process -Id $id -ErrorAction SilentlyContinue; if ($p) { [void]$p.CloseMainWindow(); if (-not $p.WaitForExit(8000)) { $p.Kill() } } }