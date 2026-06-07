# Windows Native Build

This document describes the local Windows x64 native client build for the
desktop app. It produces an NSIS installer and updater manifest in
`apps/desktop/release`.

## Prerequisites

- Run from a Windows host.
- Use Bun from the repo root package manager configuration.
- Ensure dependencies are current before packaging:

```powershell
bun install --ignore-scripts
```

This matters because Electron Builder traverses the Bun workspace dependency
tree during packaging. A stale install can leave package links pointing at
older versions and cause errors such as:

```text
Production dependency @better-auth/api-key not found for package @superset/desktop
```

## Build

Run these commands from `apps/desktop`:

```powershell
bun run clean:dev
bun run compile:app
bun run prepare:native-binaries
bun run package -- --publish never --config electron-builder.ts --win --x64
```

`compile:app` builds the Electron main, preload, renderer, and bundled CLI.
`prepare:native-binaries` ensures the Electron native runtime bindings are
available before packaging. The `package` command runs the desktop
`prepackage` steps, validates native runtime dependencies, and invokes
Electron Builder for the Windows x64 NSIS target.

## Expected Outputs

After a successful build, verify these files exist:

```powershell
Get-Item release\Superset-*-x64.exe
Get-Item release\latest.yml
```

Expected artifacts:

- `release/Superset-<version>-x64.exe`
- `release/Superset-<version>-x64.exe.blockmap`
- `release/latest.yml`
- `release/win-unpacked/`

`latest.yml` is the Windows auto-update manifest. Its `path`, `sha512`, and
`size` fields should refer to the generated installer.

## Troubleshooting

If packaging fails while collecting production dependencies, refresh the Bun
install from the repo root and retry packaging:

```powershell
bun install --ignore-scripts
cd apps\desktop
bun run package -- --publish never --config electron-builder.ts --win --x64
```

If the built app fails to launch because of a native binding lookup error, rerun
native binary preparation before packaging again:

```powershell
bun run prepare:native-binaries
bun run package -- --publish never --config electron-builder.ts --win --x64
```
