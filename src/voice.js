// Voice typing. Chromium's own speech recognition does not work in Electron, so Windows listens instead:
// Velm presses Win + H, and the words appear in the field that has the cursor. Velm never gets the sound.
const { spawn } = require('node:child_process');
const path = require('node:path');

const IDLE = 60 * 1000;

// Waits for a line of key codes and presses them, but only while a window of Velm is in front.
const HELPER = (pid) => `
Add-Type -Namespace Velm -Name Keys -MemberDefinition '
[DllImport("user32.dll")] public static extern void keybd_event(byte key, byte scan, uint flags, UIntPtr extra);
[DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
[DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr window, out uint pid);';
while ($line = [Console]::In.ReadLine()) {
  $front = [uint32]0; [void][Velm.Keys]::GetWindowThreadProcessId([Velm.Keys]::GetForegroundWindow(), [ref]$front);
  if ($front -ne ${pid}) { 'away'; continue }
  $keys = @($line.Split(' ') | ForEach-Object { [byte]$_ });
  foreach ($key in $keys) { [Velm.Keys]::keybd_event($key, 0, 0, [UIntPtr]::Zero) }
  [array]::Reverse($keys);
  foreach ($key in $keys) { [Velm.Keys]::keybd_event($key, 0, 2, [UIntPtr]::Zero) }
  'pressed'
}`;

const Voice = {
  able: process.platform === 'win32',
  keys: [0x5B, 0x48], // Win + H
  helper: null,

  // The helper takes about a second to start: it is called as soon as the cursor comes to the microphone.
  warm() {
    if (!this.able) return;
    clearTimeout(this.clock);
    this.clock = setTimeout(() => this.stop(), IDLE);
    if (this.helper) return;
    const shell = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
    const helper = this.helper = spawn(shell, ['-NoProfile', '-NonInteractive', '-Command', HELPER(process.pid)], { windowsHide: true, stdio: ['pipe', 'ignore', 'ignore'] });
    const gone = () => { if (this.helper === helper) this.helper = null; };
    helper.on('error', (error) => { console.error('voice:', error.message); gone(); });
    helper.on('exit', gone);
    helper.stdin.on('error', gone);
  },

  press() {
    this.warm();
    this.helper?.stdin.write(this.keys.join(' ') + '\n');
  },

  // Without input the helper ends by itself, also when Velm is gone.
  stop() { clearTimeout(this.clock); this.helper?.stdin.end(); this.helper = null; }
};

module.exports = Voice;
