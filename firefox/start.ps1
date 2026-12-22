# Opens Velm. The engine keeps a remembered copy of its window in the profile and does not notice
# a new interface when the build number is the same, so after every change that copy is thrown away.
param([string]$Source = 'C:\mozilla-source\velm', [string]$Profile_ = 'C:\mozilla-source\velm-profile')
$bin = "$Source\obj-velm\dist\bin"
$newest = (Get-ChildItem "$bin\browser\chrome\browser\content\browser\velm", "$bin\browser\chrome\browser\content\browser\browser.xhtml", "$bin\browser\defaults\preferences", "$bin\chrome\ru.manifest" -Recurse -File | Sort-Object LastWriteTime | Select-Object -Last 1).LastWriteTime
$mark = "$Profile_\velm-interface.txt"; $stamp = $newest.Ticks.ToString()
$list = @('-no-remote', '-profile', "`"$Profile_`"")
if (-not (Test-Path $mark) -or [IO.File]::ReadAllText($mark) -ne $stamp) { $list += '-purgecaches' }
Start-Process "$bin\firefox.exe" -ArgumentList $list
if (Test-Path $Profile_) { [IO.File]::WriteAllText($mark, $stamp) }