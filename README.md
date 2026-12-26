# Roblox Coblox Revival Stack

Self-hosted Coblox revival stack: a Roblox-style website/API, a React frontend, a client
bootstrapper/patcher and TLS research notes for legacy Roblox client builds (target build
`version-c1f9d027352b4852`, `0.751.0.7511602`).

> Community revival / interoperability research project. It is not affiliated with Roblox
> Corporation. Roblox binaries, certificates, databases and place files are intentionally not
> included. Use it only with clients and place files you are allowed to run and modify.

## Layout

| Path | Purpose |
|---|---|
| `server/` | Node/Express API with built-in `node:sqlite` storage. Auth (register/login/JWT), users, games, catalog/inventory, friends, and Roblox-compatible bootstrap/game-join endpoints. |
| `client/` | React + Vite frontend (Home, Discover, game pages, profile, avatar shop, create, settings, friends, login/register). |
| `bootstrapper/` | Python launcher for the local client build; optionally adds local hosts entries (`127.0.0.1`) and lists local/server places. |
| `patcher/` | Python tool that copies a Roblox build and replaces `roblox.com` with `coblox.com` in the target binaries and appends the local CA certificate to `ssl/cacert.pem`. |
| `tools/` | TLS patching/analysis helpers: embedded CA bundle patcher, runtime CA slot patcher, TLS file-access tracer (Frida) and Bloxstrap Corestrap `Modifications` installer. |

## Requirements

- Node.js 22.5+ (uses the built-in `node:sqlite` module)
- Python 3.10+
- A local Roblox client build (the TLS patch helpers are calibrated for
  `version-c1f9d027352b4852` / `0.751.0.7511602`)
- Optional: Bloxstrap, Frida (for `tools/trace_roblox_tls_files.js`), OpenSSL/cryptography for
  creating your own certificates

## Quick start (local development)

Server:

```powershell
cd server
npm install
$env:JWT_SECRET = "replace-with-a-long-random-string"
npm start
```

The server listens on HTTP `:4000`, HTTP `:80` and HTTPS `:443` (HTTPS is enabled only when
certificate files exist, see below). `JWT_SECRET` is required; the server exits at startup if it
is missing.

Client:

```powershell
cd client
npm install
npm run dev
```

Open `http://localhost:5173`; Vite proxies `/api` to `http://localhost:4000`.

Single-host production build:

```powershell
cd client
npm run build
cd ..\server
$env:JWT_SECRET = "replace-with-a-long-random-string"
npm start
```

Then open `http://localhost:4000`.

## Certificates (not included)

Create your own local CA/server certificates and place them where the server expects them:

- `server/certs/coblox.crt` + `server/certs/coblox.key` - certificate for `coblox.com` (or your
  own patched domain)
- `certs_selfsigned/server.crt` + `certs_selfsigned/server.key` - optional certificate for
  `roblox.com` when testing unpatched clients

Both directories are ignored by git. The Node server selects certificates by SNI for
`coblox.com` and `roblox.com` (including subdomains) and falls back to the default certificate.
Never commit private keys.

## Bootstrapper

```powershell
python bootstrapper\bootstrapper.py --build "$env:LOCALAPPDATA\Bloxstrap\Versions\version-c1f9d027352b4852" --place 1
```

Without `--build`, set `buildPath` in `bootstrapper/config.json`. Options:

- `--place <id>` join a place id
- `--list` list places known to the server and in `places/`
- `--no-hosts` skip editing `%SystemRoot%\System32\drivers\etc\hosts` (requires admin)
- `--server <url>` override server URL

`bootstrapper/hostspatch.bat` adds the same local hosts mappings manually.

## Patcher

```powershell
python patcher\patcher.py --build "$env:LOCALAPPDATA\Bloxstrap\Versions\version-c1f9d027352b4852"
```

Writes a patched copy to `patched/` and appends `server/certs/coblox.crt` to the copied build's
`ssl/cacert.pem` when both exist. Use `--out <dir>` to choose another output directory. Run
`bootstrapper\hostspatch.bat` as administrator if you want `*.roblox.com` / `*.coblox.com` mapped
to `127.0.0.1`.

## TLS notes and tools

For build `0.751.0.7511602`, `RobloxPlayerBeta.exe` statically links OpenSSL/libcurl and embeds a
151-certificate curl CA bundle in `.rdata` (`file offset 0x712b250..0x7167e59`). The
`ssl/cacert.pem` next to the client is also consulted, but a patched external bundle alone is not
enough for every request.

- `tools/patch_embedded_cacert.py <input.exe> <cert.crt> <output.exe>` replaces one equal-sized
  PEM block inside the embedded CA bundle without changing the PE size or layouts.
- `tools/patch_process_embedded_ca.py <pid> <cert.crt>` temporarily patches the runtime CA slot of
  a running client (build-specific RVA/slot size; see the constants in the file). It restores page
  protection after writing and verifies the readback.
- `tools/install_coblox_corestrap_mod.ps1 -PatchedExe <exe>` installs a patched executable into
  Bloxstrap's `Modifications` folder, adds it to `PlayerState.json`'s `ModManifest`, disables
  Bloxstrap updates and verifies the original build hash. Pass `-ExpectedPatchedSha256` to also
  pin an expected patched hash.
- `tools/trace_roblox_tls_files.js` is a Frida script that logs certificate/SSL/curl file and
  environment access in the target process (`frida -f RobloxPlayerBeta.exe -l tools\trace_roblox_tls_files.js`).

## Server API overview

- `POST /api/auth/register`, `POST /api/auth/login` - create account / obtain JWT; set
  `Authorization: Bearer <token>` for protected endpoints.
- `GET/POST /api/games`, `GET/PATCH /api/games/:id`, `POST /api/games/:id/like` - browse, create,
  edit and like games; `GET /api/games/:id` increments the visit counter.
- `GET /api/catalog`, `POST /api/catalog/:id/buy`, `GET /api/catalog/inventory/me`,
  `POST /api/catalog/inventory/:itemId/equip` - Robux catalog and inventory.
- `GET /api/users/me`, `PATCH /api/users/me`, `GET /api/users/:username` - profiles.
- `GET /api/friends`, `GET /api/friends/pending`, `POST /api/friends/:username`,
  `POST /api/friends/:id/accept` - friend requests.
- Roblox-compatible bootstrap endpoints under `/v2/...`, `/v1/...`, `/game/...` (client version,
  user channel, application settings, place details, join scripts and auth endpoints).

The database is created at `server/data/coblox.db` on first start. A demo user `roblox` is seeded
with a random password and cannot be logged into; register your own account through the UI or
`/api/auth/register`.

## License

MIT - see [LICENSE](LICENSE).
