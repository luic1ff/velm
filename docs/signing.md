# Code signing

**Velm is not signed yet.** Windows may warn you when you install it. Take the installer only from [Releases](../../../releases) of this repository.

We want to apply to [SignPath Foundation](https://signpath.org), which signs open source programs for free. What it asks for, and where we are:

| Asked for | Velm |
|---|---|
| Open source licence for everything | Yes, [MPL 2.0](../LICENSE); the engine is Mozilla's, MPL 2.0 too |
| Released, described, can be removed | Yes: [Releases](../../../releases), [README](../README.md), `Uninstall.exe` and the list of programs in Windows |
| Privacy policy | [PRIVACY.md](../PRIVACY.md), a draft for now |
| Built automatically from this code | Yes: [build.yml](../.github/workflows/build.yml) makes the installer on GitHub's computers from the sources |
| Known and trusted by people | Not yet: the project is new |

What would be signed: the installer, `Velm.exe`, `Uninstall.exe`. The engine's own files come from Mozilla.

## Updates are signed already

Velm takes its updates from the release `updates` of this repository. The list of files is signed with the author's key (Ed25519), and every file is checked against the list. An update with another signature, or a changed file, is not installed. This does not depend on the signature for Windows. How it works: [VelmUpdate.sys.mjs](../firefox/ui/VelmUpdate.sys.mjs), how it is checked: [update.js](../firefox/update.js).
