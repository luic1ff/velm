// The small programs around the engine. The compiler for them is a part of Windows, nothing is downloaded.
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { execFileSync } = require('node:child_process');
const net = path.join(process.env.WINDIR, 'Microsoft.NET', 'Framework64', 'v4.0.30319'), icons = path.join(__dirname, '..', 'icons');
exports.logo = '/resource:' + path.join(icons, '256.png') + ',logo.png';

// `version` is what stands in velm.json, `release` is release.json.
exports.compiler = (version, release) => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'velm-setup-')), numbers = path.join(work, 'version.cs'), manifest = path.join(work, 'app.manifest'), four = release.number;
  fs.writeFileSync(numbers, `[assembly: System.Reflection.AssemblyVersion("${four}")]\n[assembly: System.Reflection.AssemblyFileVersion("${four}")]\n[assembly: System.Reflection.AssemblyInformationalVersion("${release.name}")]\n[assembly: System.Reflection.AssemblyDescription("Velm ${release.name}, ${version.build}, engine ${version.version}")]\n`);
  // Without the manifest Windows would ask for administrator rights because of the name, and draw the window blurred.
  fs.writeFileSync(manifest, `<?xml version="1.0" encoding="utf-8"?>
<assembly manifestVersion="1.0" xmlns="urn:schemas-microsoft-com:asm.v1">
  <trustInfo xmlns="urn:schemas-microsoft-com:asm.v3"><security><requestedPrivileges><requestedExecutionLevel level="asInvoker" uiAccess="false"/></requestedPrivileges></security></trustInfo>
  <compatibility xmlns="urn:schemas-microsoft-com:compatibility.v1"><application><supportedOS Id="{8e0f7a12-bfb3-4fe8-b9a5-48fd50a15a9a}"/></application></compatibility>
  <application xmlns="urn:schemas-microsoft-com:asm.v3"><windowsSettings><dpiAware xmlns="http://schemas.microsoft.com/SMI/2005/WindowsSettings">true</dpiAware></windowsSettings></application>
  <dependency><dependentAssembly><assemblyIdentity type="win32" name="Microsoft.Windows.Common-Controls" version="6.0.0.0" processorArchitecture="*" publicKeyToken="6595b64144ccf1df" language="*"/></dependentAssembly></dependency>
</assembly>
`);
  return {
    work,
    compile(source, result, ...more) {
      try {
        execFileSync(path.join(net, 'csc.exe'), ['/nologo', '/target:winexe', '/platform:x64', '/optimize+', '/codepage:65001', '/win32icon:' + path.join(icons, 'velm.ico'), '/win32manifest:' + manifest, '/out:' + result,
          '/r:System.Windows.Forms.dll', '/r:System.Drawing.dll', '/r:System.IO.Compression.dll', ...more, ...[source, 'Tidy.cs', 'Browser.cs'].map((name) => path.join(__dirname, name)), numbers], { cwd: net, encoding: 'utf8' });
      } catch (error) { throw new Error(source + ':\n' + error.stdout); }
    },
    done() { for (const f of [numbers, manifest]) fs.unlinkSync(f); },
  };
};
