<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/hero-dark.png">
  <img src="./docs/assets/hero-light.png" alt="Velm, a calm and fast browser">
</picture>

<br>

<img src="./docs/assets/velm.svg" width="84" align="left" alt="">

### `Velm`

![Windows 10 and 11](https://img.shields.io/badge/Windows-10%20%7C%2011-1f7088)
![Engine: Gecko](https://img.shields.io/badge/engine-Gecko-3fa3ba)
![License: MPL 2.0](https://img.shields.io/badge/license-MPL--2.0-86cbd9)
![Status: beta](https://img.shields.io/badge/status-beta-e0a070)

Velm is a browser with an interface of its own on top of the Firefox engine: glass, soft colours, smooth motion and nothing extra on the screen.

<div>
  <a href="../../releases">Download</a>
  •
  <a href="#what-it-can-do">Features</a>
  •
  <a href="./docs/building.md">Build</a>
  •
  <a href="./PRIVACY.md">Privacy (ru)</a>
  •
  <a href="./README.ru.md">Русский</a>
</div>

> [!NOTE]
> This is a test version: small bugs are possible. Updates arrive by themselves.

## What it can do

<table>
  <tr>
    <td width="50%"><img src="./docs/assets/search.png" alt="Search over a page"><br><b>One field for everything.</b> <kbd>Ctrl</kbd>+<kbd>K</kbd> finds pages, tabs and commands.</td>
    <td width="50%"><img src="./docs/assets/island.png" alt="A page without panels and a small island below"><br><b>No panels.</b> The page takes the whole window, and a small island stays below. It also shows music, downloads and a timer.</td>
  </tr>
  <tr>
    <td><img src="./docs/assets/settings.png" alt="Settings in the dark theme"><br><b>Yours in a minute.</b> Your own background and quick buttons, light and dark themes, colours, tabs at the side or on top. The window takes the colour of the site.</td>
    <td><img src="./docs/assets/welcome.png" alt="The welcome screen"><br><b>An easy move.</b> Bookmarks, history, passwords and sign-ins from Firefox; bookmarks and history from Chrome and its relatives.</td>
  </tr>
</table>

- **Protection:** blocks ads and trackers, can be turned off for one site
- **Translation on your computer:** the text of the page is not sent anywhere
- **Equalizer:** five sliders for the sound of sites
- **No telemetry:** Velm has no servers, accounts or statistics
- **Smooth motion** at the refresh rate of your screen, tested at 200 Hz
- **Rostok,** a small sprout who sits on the search field of the new tab: reads, fishes, drinks tea, listens to your music. Can be turned off
- **Two pages side by side,** private windows, dark mode for sites, developer tools
- **Eight languages:** English, Русский, Українська, Deutsch, Español, Français, Polski, Română

## Install

1. Take `VelmSetup-….exe` from [Releases](../../releases). Windows 10 or 11, 64-bit, no administrator rights needed.
2. The program is [not signed yet](./docs/signing.md), so Windows may warn you: **More info → Run anyway**.
3. From beta 10 on Velm updates itself: it takes the new version in the background and puts it in place when you close it. The switch is in the settings.

Bookmarks and passwords stay on the computer when you remove Velm, unless you ask to delete them.

## Shortcuts

| | |
|---|---|
| <kbd>Ctrl</kbd>+<kbd>K</kbd> | Search and commands |
| <kbd>Ctrl</kbd>+<kbd>T</kbd> / <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>T</kbd> | New tab / bring back a closed one |
| <kbd>F10</kbd> | No panels |
| <kbd>F12</kbd> | Developer tools |
| <kbd>F1</kbd> | All shortcuts |

## How it is made

| Folder | What is there |
|---|---|
| [`firefox/`](./firefox) | The browser: scripts that turn the Firefox sources into Velm, the interface, the installer, the checks |
| [`src/`](./src) | The first version, on Electron. Finished; the current one still shares some of its files ([about it](./docs/electron.md), ru) |
| [`docs/`](./docs) | [How to build](./docs/building.md) and pictures |

Found a bug or have an idea? Use **Leave feedback** in the menu of Velm, or open an issue. See also [how to help](./CONTRIBUTING.md).

## License

[Mozilla Public License 2.0](./LICENSE). Licences of other components are in [`src/licenses.txt`](./src/licenses.txt).

Velm is based on Mozilla Firefox source code, but it is an independent project, not made or endorsed by Mozilla. Firefox is a trademark of the Mozilla Foundation. The pictures show Wikipedia pages, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
