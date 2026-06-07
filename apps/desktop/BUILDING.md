# Development

Run the dev server without env validation or auth:

```bash
SKIP_ENV_VALIDATION=1 bun run dev
```

This skips environment variable validation and the sign-in screen. Desktop chat also falls back to local-only session bootstrap in this mode, so you can test chat/streaming without the cloud API as long as you have local model credentials configured.

# Release

When building for release, make sure `node-pty` is built for the correct architecture with `bun run install:deps`, then run `bun run release`.

# Linux (AppImage) local build

From `apps/desktop`:

```bash
bun run clean:dev
bun run compile:app
bun run package -- --publish never --config electron-builder.ts
```

Expected outputs in `apps/desktop/release/`:

- `*.AppImage`
- `*-linux.yml` (Linux auto-update manifest)

# Linux auto-update verification (local)

From `apps/desktop` after packaging:

```bash
ls -la release/*.AppImage
ls -la release/*-linux.yml
```

If both files exist, packaging produced the Linux artifact + updater metadata that `electron-updater` expects.

# Windows (NSIS) local build

From `apps/desktop`:

```bash
bun run clean:dev
bun run compile:app
bun run package -- --publish never --config electron-builder.ts --win --x64
```

`prepackage` now runs `prepare:native-binaries` automatically to fetch the
Electron `better-sqlite3` binding before packaging.

Expected outputs in `apps/desktop/release/`:

- `*.exe`
- `latest.yml` (Windows auto-update manifest)

# Windows auto-update verification (local)

From `apps/desktop` after packaging:

```bash
ls -la release/*.exe
ls -la release/latest.yml
```

If both files exist, packaging produced the Windows installer + updater metadata that `electron-updater` expects.

# Windows native binding troubleshooting

If the app crashes on launch with `better-sqlite3` binding lookup errors, run:

```bash
bun run prepare:native-binaries
```

Then rebuild the installer:

```bash
bun run package -- --publish never --config electron-builder.ts --win --x64
```
