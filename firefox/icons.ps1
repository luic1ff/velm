# Draws the logo of Velm, two petals without any plate behind them, in every size and into velm.ico.
# The colours are in the middle of the scale, so that they are seen on a light and on a dark taskbar.
Add-Type -AssemblyName System.Drawing
$out = "$PSScriptRoot\icons"
function New-Logo([int]$size) {
  $image = New-Object Drawing.Bitmap $size, $size, ([Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [Drawing.Graphics]::FromImage($image); $g.SmoothingMode = 'AntiAlias'; $g.PixelOffsetMode = 'HighQuality'; $g.Clear([Drawing.Color]::Transparent)
  $k = $size * 0.96 / 16; $g.TranslateTransform($size / 2 - 10 * $k, $size / 2 - 10 * $k); $g.ScaleTransform($k, $k)
  foreach ($p in @(@(2,3, 7,4, 9,9, 10,17, 5,15, 2,10, 2,3, '#3fa3ba', '#1f7088'), @(18,3, 17,9, 15,13, 11.5,16, 11.5,10, 13,5, 18,3, '#86cbd9', '#4c9fb3'))) {
    $path = New-Object Drawing.Drawing2D.GraphicsPath
    $path.AddBezier($p[0], $p[1], $p[2], $p[3], $p[4], $p[5], $p[6], $p[7]); $path.AddBezier($p[6], $p[7], $p[8], $p[9], $p[10], $p[11], $p[12], $p[13]); $path.CloseFigure()
    $brush = New-Object Drawing.Drawing2D.LinearGradientBrush (New-Object Drawing.PointF 10, 2), (New-Object Drawing.PointF 10, 18), ([Drawing.ColorTranslator]::FromHtml($p[14])), ([Drawing.ColorTranslator]::FromHtml($p[15]))
    $g.FillPath($brush, $path); $brush.Dispose(); $path.Dispose()
  }
  $g.Dispose(); $image
}
# Small sizes are plain bitmaps (bottom row first, then an empty mask): old code cannot read pictures inside an icon.
function Get-Frame($image) {
  $n = $image.Width; if ($n -ge 256) { return , (Get-Png $image) }
  $m = New-Object IO.MemoryStream; $w = New-Object IO.BinaryWriter $m; $mask = [int][math]::Ceiling($n / 32) * 4 * $n
  foreach ($v in 40, $n, (2 * $n)) { $w.Write([int]$v) }; $w.Write([uint16]1); $w.Write([uint16]32); foreach ($v in 0, (4 * $n * $n + $mask), 0, 0, 0, 0) { $w.Write([int]$v) }
  $bits = $image.LockBits((New-Object Drawing.Rectangle 0, 0, $n, $n), 'ReadOnly', 'Format32bppArgb'); $row = New-Object byte[] (4 * $n)
  for ($y = $n - 1; $y -ge 0; $y--) { [Runtime.InteropServices.Marshal]::Copy([IntPtr]($bits.Scan0.ToInt64() + $y * $bits.Stride), $row, 0, $row.Length); $w.Write($row) }
  $image.UnlockBits($bits); $w.Write((New-Object byte[] $mask)); , $m.ToArray()
}
function Get-Png($image) { $m = New-Object IO.MemoryStream; $image.Save($m, [Drawing.Imaging.ImageFormat]::Png); , $m.ToArray() }
foreach ($size in 16, 22, 24, 32, 48, 64, 70, 128, 150, 192, 256, 384, 512) { $i = New-Logo $size; $i.Save("$out\$size.png", [Drawing.Imaging.ImageFormat]::Png); $i.Dispose() }
# An icon file is a table of sizes and the pictures after it.
$sizes = 16, 20, 24, 32, 40, 48, 64, 128, 256; $pictures = foreach ($size in $sizes) { $i = New-Logo $size; , (Get-Frame $i); $i.Dispose() }
$file = New-Object IO.MemoryStream; $w = New-Object IO.BinaryWriter $file; $w.Write([uint16]0); $w.Write([uint16]1); $w.Write([uint16]$sizes.Count); $at = 6 + 16 * $sizes.Count
for ($n = 0; $n -lt $sizes.Count; $n++) { $b = [byte]($sizes[$n] % 256); $w.Write($b); $w.Write($b); $w.Write([uint16]0); $w.Write([uint16]1); $w.Write([uint16]32); $w.Write([uint32]$pictures[$n].Length); $w.Write([uint32]$at); $at += $pictures[$n].Length }
foreach ($p in $pictures) { $w.Write($p) }
[IO.File]::WriteAllBytes("$out\velm.ico", $file.ToArray())