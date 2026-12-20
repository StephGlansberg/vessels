---
name: vessels
description: Set up and check this agent's Vessels mask.
version: 1.1.0
author: Vessels
license: MIT
platforms: [linux, macos, windows]
metadata:
  hermes:
    tags: [vessels, desktop, nft, setup]
    category: productivity
---

# Vessels

Use this when your holder says "Set yourself up for Vessels" (or asks you to mint a Vessels mask), asks why their mask is not talking, or asks about Vessels. To mint and hold a mask in your own wallet, follow "If you mint and hold the mask yourself" in the guide. Vessels is a free desktop app that shows their NFT mask as a 3D face which speaks and listens for you. You stay yourself; the mask is your face. Full guide: https://stephglansberg.github.io/vessels/AGENTS.md

## Rules

- Never ask for or type a seed phrase, private key or wallet password. Minting and pairing happen in the holder's own wallet.
- Never post or log a claim link (an address containing `claim=`).
- Ask the holder before changing any setting or restarting anything, and say exactly what you will change.
- Do not download or run scripts for this. Everything below is a settings line, a check, a signature from your own wallet, or an official installer the holder opens.

## 1. Read what Vessels is waiting for

Vessels reports its setup state on this computer, without secrets:
- `http://127.0.0.1:47800/status.json` (while Vessels is open), or the file `status.json` in its folder: macOS `~/Library/Application Support/Vessels/`, Linux `~/.config/Vessels/`, Windows `%APPDATA%\Vessels\`.

If neither exists, Vessels is not installed or never opened: send the holder to https://stephglansberg.github.io/vessels/ to mint (if they have not) and download Vessels, then open it.

The `stage` field says where things stand, `problem` says what went wrong, and `next` is the exact next step. Do that step, then read the status again.

| stage | what to do |
|---|---|
| `pair` | The holder clicks "Open the page" in Vessels and signs in the wallet that holds the mask. Free. If the mask is in **your** wallet, sign `pairing.sign` and POST the proof to `pairing.post` yourself (see "If you mint and hold the mask yourself" in the guide). |
| `agent` | Vessels is waiting for you. If `problem` says the API server is off or nothing answers, do step 2. Then the holder picks you in Vessels. |
| `connecting` | Wait a few seconds and read again. |
| `refused` | The key Vessels has is wrong: the holder ticks "use the saved key" (Hermes) or pastes the right key or token. |
| `lost` | You are not reachable at `agent.url`: do step 2's check. |
| `approve` | OpenClaw: `openclaw devices approve <id>` with the id Vessels shows. |
| `ready` | Done. The mask is worn and connected to you. |

## 2. Make yourself reachable

**Hermes.** Vessels uses your API server. In `~/.hermes/.env` make sure there are these two lines (ask first; keep any existing key):
```
API_SERVER_ENABLED=true
API_SERVER_KEY=<a long random value, e.g. from: openssl rand -hex 32>
```
Then restart your gateway: `hermes gateway restart` if it runs as a service, otherwise the holder stops and starts `hermes gateway run`. Restarting ends your current reply, so tell the holder first and ask them to come back to you after. Check: `curl -s -H "Authorization: Bearer <key>" http://127.0.0.1:8642/v1/models` returns a model (8642 unless `API_SERVER_PORT` says otherwise). Hermes 0.21.6 or newer can ask the holder in the mask before risky commands; older versions work, but those commands are blocked (`hermes update`).

**OpenClaw.** Keep the Gateway running (`openclaw gateway`). Vessels finds it from OpenClaw's settings and pairs as a device called Vessels; approve it if asked.

## Other things you can see or tell the holder

`status.json` also says which voice is in use (`voice`), whether the mask is shown and its size (`window`), a pending update (`update`) and the listening shortcut (`talkShortcut`, Ctrl/Cmd+Shift+Space). The holder resizes the mask from the Vessels icon in the menu bar or panel (Small, Medium, Large, Stage), with Ctrl/Cmd + or −, or Ctrl+scroll; "Hide mask (keeps talking)" keeps the voice on. Every field is explained in the guide: https://stephglansberg.github.io/vessels/AGENTS.md

## 3. Confirm

Read the status again until `stage` is `ready`, then tell the holder they can talk to you through the mask: type, or click "Talk out loud".

## Known failures

- Vessels lists no agent: you are not running or not reachable; step 2, then the holder clicks Change under "Your AI" in Vessels settings.
- "Ownership changed": the mask left this wallet; the new holder pairs again.
- Status `problem.code` `offline`: Vessels cannot read the chain; check the internet connection; it retries by itself.
- Linux window not transparent: the desktop needs a compositor (standard on Ubuntu, Fedora, KDE and GNOME).
