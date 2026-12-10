# OUS-OS: notes for Claude

## Project
- OUS-OS is an original browser desktop (no VUS OS code; keep it that way). Main file: `index.html` (core: storage, file system, windows, desktop, taskbar, Start, lock, Files, Settings). Repo: GitHub `olivergptreal/PAS-OS`, branch main, private/public status decided by the user. Apps are fetched from raw.githubusercontent.com (`OS_REPO`), so the repo must be public for the multi-file version; `OUS-OS.html` (built by `tools/build_single.py`) works alone.
- Olive GPT Archive: copy of the user's olive-gpt-archive site in `apps/archive/` (games, covers); `apps/archive.js` opens it in a frame (patches app.js at load: optional Nostr import, guest mode, games sent by postMessage). Re-copy files from the archive repo when it changes.
- Apps: `APPS` list in index.html. kind `native` (Files, Settings, Recycle Bin), `mod` (`apps/x.js`, `export default { open(root, os, arg) }`) and `html` (`apps/x.html`, shown in an iframe). `os` has `storage.get/set`, `setTitle`, `notify`, `guard`, `onClose`, `fs`, `openApp`, `sys.*`.
- Files: `fs` in index.html (IndexedDB "ous-fs"); roots desktop, documents, downloads, pictures, music, videos, trash.
- Rules from the user: plain-language comments, no proxy, no OUS Launcher / game-hub work, no code copied from VUS.
- ALWAYS bump `OS_VERSION` in index.html (get it with `TZ=America/New_York date '+%-m.%-d.%Y %-I:%M %p'`) and add an entry at the top of `upd.txt` with the same time. Rebuild `OUS-OS.html` with `python3 tools/build_single.py` and send it.
- Testing: headless Chromium via Playwright in the sandbox (open OUS-OS.html with file://).
