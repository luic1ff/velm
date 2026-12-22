# Puts the engine's own translations (firefox/langpacks, made by Mozilla for the same version) into the built program.
# Runs after every build. Name of the browser in them becomes Velm.
param([string]$Source = 'C:\mozilla-source\velm')
Add-Type -AssemblyName System.IO.Compression.FileSystem
$bin = "$Source\obj-velm\dist\bin"; $utf8 = New-Object Text.UTF8Encoding $false; $codes = @('en-US')
foreach ($pack in Get-ChildItem "$PSScriptRoot\langpacks" -Filter *.xpi) {
  $code = $pack.BaseName; $zip = [IO.Compression.ZipFile]::OpenRead($pack.FullName)
  try {
    $read = New-Object IO.StreamReader ($zip.GetEntry('manifest.json').Open()); $manifest = $read.ReadToEnd() | ConvertFrom-Json; $read.Close()
    foreach ($entry in $zip.Entries) {
      if ($entry.FullName -notmatch '^(browser/)?(chrome|localization)/' -or $entry.FullName.EndsWith('/')) { continue }
      $to = [IO.Path]::GetFullPath((Join-Path $bin $entry.FullName))
      if (-not $to.StartsWith("$bin\")) { throw "Bad path in $($pack.Name): $($entry.FullName)" }
      [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($to))
      [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $to, $true)
    }
  } finally { $zip.Dispose() }
  $brand = "$bin\browser\localization\$code\branding"
  if (Test-Path "$Source\browser\branding\velm\locales\en-US\brand.ftl") { [void][IO.Directory]::CreateDirectory($brand); Copy-Item "$Source\browser\branding\velm\locales\en-US\brand.ftl" $brand -Force }
  $res = $manifest.languages.$code.chrome_resources
  foreach ($root in '', 'browser/') {
    $lines = foreach ($p in $res.PSObject.Properties) {
      $place = if ($p.Value -is [string]) { $p.Value } else { $p.Value.win }
      if ($place.StartsWith($root + 'chrome/')) { "locale $($p.Name) $code $($place.Substring(($root + 'chrome/').Length))" }
    }
    if (-not $lines) { throw "No strings of $code in '$root'" } # an empty list left half of the engine in English once
    $dir = Join-Path $bin $root
    [IO.File]::WriteAllText("$dir\chrome\$code.manifest", ($lines -join "`n") + "`n", $utf8)
    $main = "$dir\chrome.manifest"; $text = [IO.File]::ReadAllText($main); $line = "manifest chrome/$code.manifest"
    if ($text -notmatch "(?m)^$([regex]::Escape($line))\s*$") { [IO.File]::WriteAllText($main, $text.TrimEnd() + "`n$line`n", $utf8) }
  }
  Copy-Item "$Source\browser\branding\velm\locales\en-US\brand.properties" "$bin\browser\chrome\$code\locale\branding\" -Force -ErrorAction SilentlyContinue
  $codes += $code
}
[IO.File]::WriteAllText("$bin\res\multilocale.txt", ($codes -join ',') + "`n", $utf8)
"Languages of the engine: $($codes -join ', ')"