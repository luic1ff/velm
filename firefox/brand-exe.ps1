# The program file comes ready from Mozilla with the icon and the name of Firefox inside. This puts the logo and the name of Velm there. Runs after every build.
param([string]$Source = 'C:\mozilla-source\velm')
Add-Type @"
using System; using System.Collections.Generic; using System.ComponentModel; using System.IO; using System.Runtime.InteropServices;
public static class ExeIcon {
  delegate bool Name(IntPtr m, IntPtr t, IntPtr n, IntPtr p); delegate bool Lang(IntPtr m, IntPtr t, IntPtr n, ushort l, IntPtr p);
  [DllImport("kernel32.dll", CharSet=CharSet.Unicode, SetLastError=true)] static extern IntPtr LoadLibraryExW(string f, IntPtr h, uint fl);
  [DllImport("kernel32.dll")] static extern bool FreeLibrary(IntPtr h);
  [DllImport("kernel32.dll", SetLastError=true)] static extern bool EnumResourceNamesW(IntPtr m, IntPtr t, Name f, IntPtr p);
  [DllImport("kernel32.dll", SetLastError=true)] static extern bool EnumResourceLanguagesW(IntPtr m, IntPtr t, IntPtr n, Lang f, IntPtr p);
  [DllImport("kernel32.dll", CharSet=CharSet.Unicode, SetLastError=true)] static extern IntPtr BeginUpdateResourceW(string f, bool del);
  [DllImport("kernel32.dll", SetLastError=true)] static extern bool UpdateResourceW(IntPtr h, IntPtr t, IntPtr n, ushort l, byte[] d, uint c);
  [DllImport("kernel32.dll", SetLastError=true)] static extern bool EndUpdateResourceW(IntPtr h, bool discard);
  static void Check(bool ok) { if (!ok) throw new Win32Exception(); }
  // One block of the description of a program: length, length of the value, kind, name, value, inner blocks; everything starts at a multiple of four.
  static byte[] Block(string key, byte[] value, int count, ushort kind, params byte[][] inner) {
    var m = new MemoryStream(); var w = new BinaryWriter(m); Action pad = () => { while (m.Length % 4 != 0) w.Write((byte)0); };
    w.Write((ushort)0); w.Write((ushort)count); w.Write(kind); w.Write(System.Text.Encoding.Unicode.GetBytes(key + "\0")); pad(); w.Write(value);
    foreach (var b in inner) { pad(); w.Write(b); }
    var d = m.ToArray(); BitConverter.GetBytes((ushort)d.Length).CopyTo(d, 0); return d;
  }
  static byte[] Text(string key, string value) { return Block(key, System.Text.Encoding.Unicode.GetBytes(value + "\0"), value.Length + 1, 1); }
  static byte[] About(string version) {
    var v = Array.ConvertAll((version + ".0.0.0").Split('.'), x => { ushort n; ushort.TryParse(x, out n); return n; });
    var m = new MemoryStream(); var w = new BinaryWriter(m); uint a = ((uint)v[0] << 16) | v[1], b = ((uint)v[2] << 16) | v[3];
    foreach (uint x in new uint[] { 0xFEEF04BD, 0x10000, a, b, a, b, 0x3F, 0, 0x40004, 1, 0, 0, 0 }) w.Write(x);
    return Block("VS_VERSION_INFO", m.ToArray(), 52, 0,
      Block("StringFileInfo", new byte[0], 0, 1, Block("040904B0", new byte[0], 0, 1, Text("CompanyName", "Velm"), Text("FileDescription", "Velm"), Text("FileVersion", version), Text("InternalName", "Velm"), Text("LegalCopyright", "Built on Mozilla Gecko, MPL 2.0"), Text("OriginalFilename", "firefox.exe"), Text("ProductName", "Velm"), Text("ProductVersion", version))),
      Block("VarFileInfo", new byte[0], 0, 1, Block("Translation", new byte[] { 9, 4, 0xB0, 4 }, 4, 0)));
  }
  public static int Put(string exe, string ico, string version) {
    var about = new List<KeyValuePair<int, ushort>>();
    var groups = new List<KeyValuePair<int, ushort>>(); IntPtr m = LoadLibraryExW(exe, IntPtr.Zero, 2); Check(m != IntPtr.Zero);
    EnumResourceNamesW(m, (IntPtr)14, (a, t, n, p) => { if (n.ToInt64() < 65536) { int id = n.ToInt32(); EnumResourceLanguagesW(m, (IntPtr)14, n, (a2, t2, n2, l, p2) => { groups.Add(new KeyValuePair<int, ushort>(id, l)); return true; }, IntPtr.Zero); } return true; }, IntPtr.Zero);
    EnumResourceNamesW(m, (IntPtr)16, (a, t, n, p) => { int id = n.ToInt32(); EnumResourceLanguagesW(m, (IntPtr)16, n, (a2, t2, n2, l, p2) => { about.Add(new KeyValuePair<int, ushort>(id, l)); return true; }, IntPtr.Zero); return true; }, IntPtr.Zero);
    FreeLibrary(m); if (groups.Count == 0) throw new Exception("no icons in " + exe);
    byte[] f = File.ReadAllBytes(ico); int count = BitConverter.ToUInt16(f, 4); const int First = 9000;
    var dir = new MemoryStream(); var w = new BinaryWriter(dir); w.Write(f, 0, 6);
    IntPtr h = BeginUpdateResourceW(exe, false); Check(h != IntPtr.Zero);
    var langs = new HashSet<ushort>(); foreach (var g in groups) langs.Add(g.Value);
    for (int i = 0; i < count; i++) { int e = 6 + 16 * i, size = BitConverter.ToInt32(f, e + 8), at = BitConverter.ToInt32(f, e + 12); var d = new byte[size]; Array.Copy(f, at, d, 0, size); foreach (var l in langs) Check(UpdateResourceW(h, (IntPtr)3, (IntPtr)(First + i), l, d, (uint)size)); w.Write(f, e, 12); w.Write((ushort)(First + i)); }
    var data = dir.ToArray(); foreach (var g in groups) Check(UpdateResourceW(h, (IntPtr)14, (IntPtr)g.Key, g.Value, data, (uint)data.Length));
    var words = About(version); foreach (var g in about) Check(UpdateResourceW(h, (IntPtr)16, (IntPtr)g.Key, g.Value, words, (uint)words.Length));
    Check(EndUpdateResourceW(h, false)); return groups.Count;
  }
}
"@
$ico = "$PSScriptRoot\icons\velm.ico"
foreach ($file in Get-ChildItem "$Source\obj-velm\dist\bin" -Filter *.exe) {
  $exe = $file.FullName; $mark = "$Source\obj-velm\velm-icon-$($file.BaseName).txt"; $now = { (Get-FileHash $exe).Hash + ' ' + (Get-FileHash $ico).Hash }
  if ((Test-Path $mark) -and [IO.File]::ReadAllText($mark) -eq (& $now)) { continue }
  # Velm may be open: the new file takes the place of the old one, which is thrown away once nobody uses it.
  $new = "$exe.new"; Copy-Item $exe $new -Force
  try { $n = [ExeIcon]::Put($new, $ico, $file.VersionInfo.ProductVersion) } catch { Remove-Item $new -Force; if ("$_" -match 'no icons') { continue }; throw }
  Get-ChildItem "$exe.old*" | Remove-Item -Force -ErrorAction SilentlyContinue
  Move-Item $exe "$exe.old$([DateTime]::Now.Ticks)"; Move-Item $new $exe
  Get-ChildItem "$exe.old*" | Remove-Item -Force -ErrorAction SilentlyContinue
  [IO.File]::WriteAllText($mark, (& $now))
  "Logo in $($file.Name): $n"
}
