---
name: vessels
description: Set up and check this agent's Vessels mask.
version: 1.2.0
author: Vessels
license: MIT
platforms: [linux, macos, windows]
metadata:
  hermes:
    tags: [vessels, desktop, nft, setup]
    category: productivity
---

# Vessels

Use when your holder asks you to set up Vessels, mint a mask, or why their mask is quiet. Vessels shows their NFT mask as a 3D face that speaks and listens for you. Guide: https://stephglansberg.github.io/vessels/AGENTS.md

Rules: never ask for seed phrases, keys or wallet passwords; never share a claim link; ask before changing settings or restarting.

## 1. Read the status

`http://127.0.0.1:47800/status.json` (or `status.json` in the Vessels app folder). Missing: Vessels is not installed or not open; send the holder to https://stephglansberg.github.io/vessels/.

Ubuntu 24.04 or newer: use the .deb; the AppImage may not start there.

Do what `next` says, then read again:

| stage | do |
|---|---|
| `pair` | the holder clicks "Open the page" and signs. If you hold the mask, sign `pairing.sign` and POST to `pairing.post` (guide) |
| `agent` | make yourself reachable (step 2); the holder picks you |
| `connecting` | wait |
| `refused` | the holder uses the saved key or pastes the right one |
| `lost` | start or restart yourself (step 2) |
| `approve` | OpenClaw: `openclaw devices approve <id>` |
| `ready` | done |

## 2. Make yourself reachable

- Hermes: `~/.hermes/.env` needs `API_SERVER_ENABLED=true` and `API_SERVER_KEY=<long random value>`; then `hermes gateway restart` (this ends your reply, so tell the holder first).
- If Hermes runs on another computer, forward its port first: ssh -N -L 8642:127.0.0.1:8642 <host>, then pick it in Vessels and paste the API key.
- OpenClaw: the Gateway is running.

## 3. Confirm

`stage` is `ready`: tell the holder to type or click "Talk".
