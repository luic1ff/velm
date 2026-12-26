# Building Velm

You need Windows 10 or 11 (64-bit), about 15 GB of free space, Node.js and [MozillaBuild](https://ftp.mozilla.org/pub/mozilla/libraries/win32/MozillaBuildSetup-Latest.exe) in `C:\mozilla-build`.

> The same steps run on a clean computer of GitHub: [build.yml](../.github/workflows/build.yml). It takes about 15 minutes there.

1. In the folder of this repository:

   ```powershell
   npm install
   ```

2. Get the Firefox sources, exactly the commit Velm is tested with (162.0.3). The depth matters: the build uses the history to find a ready engine.

   ```powershell
   mkdir C:\mozilla-source\velm
   cd C:\mozilla-source\velm
   C:\mozilla-build\msys2\cmd\git.exe init -b release
   C:\mozilla-build\msys2\cmd\git.exe remote add origin https://github.com/mozilla-firefox/firefox.git
   C:\mozilla-build\msys2\cmd\git.exe fetch --depth 60 origin e9163f3c06f1eb6c3957737c187d681367db06be
   C:\mozilla-build\msys2\cmd\git.exe checkout -B release FETCH_HEAD
   ```

3. Copy `firefox\mozconfig` to `C:\mozilla-source\velm\mozconfig`.
4. Turn the sources into Velm and build. Run it again after every change; for the interface alone `firefox\build.cmd faster` is enough.

   ```powershell
   node firefox\apply.js C:\mozilla-source\velm
   cmd /c "firefox\build.cmd"
   ```

5. Open it:

   ```powershell
   powershell -ExecutionPolicy Bypass -File firefox\start.ps1
   ```

## Program and installer

```powershell
node firefox\pack.js C:\mozilla-source\velm\obj-velm\dist\bin C:\velm-out\program
node firefox\setup.js C:\velm-out\program C:\velm-out
```

## Checks

```powershell
node firefox\look.js C:\mozilla-source\velm            # the interface
node firefox\look.js C:\mozilla-source\velm плавность  # smoothness, run it alone
node firefox\check.js C:\mozilla-source\velm           # real sites
```

More details, in Russian: [CLAUDE.md](../CLAUDE.md).
