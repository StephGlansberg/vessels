---
name: vessels
description: "Put on your mask or take it off: your face on the desktop. Also sets up and repairs Vessels. Use for: put on your mask, take off your mask, come to my desktop, is your mask on, why is my mask quiet."
version: 1.4.0
author: Vessels
license: MIT
platforms: [linux, macos, windows]
metadata:
  hermes:
    tags: [vessels, desktop, nft, setup]
    category: productivity
---

# Vessels

Use when your holder asks you to put on or take off your mask, set up Vessels, mint a mask, or why their mask is quiet. Vessels shows their NFT mask as a 3D face that speaks and listens for you. Guide: https://stephglansberg.github.io/vessels/AGENTS.md

Rules: never ask for seed phrases, keys or wallet passwords; never share a claim link; ask before changing settings or restarting.

## Put on your mask, take it off

- **On**: `curl -s -X POST http://127.0.0.1:47800/mask/on -d "one or two sentences on what we were just discussing"`. The mask appears and picks that up aloud, so nothing private; plain words, no quotes. No topic: `-d ""`.
- **Off**: `curl -s -X POST http://127.0.0.1:47800/mask/off`
- **On or not**: `window.visible` in `http://127.0.0.1:47800/status.json`.

On Windows use `curl.exe`. No answer means Vessels is closed. For "on", open it, wait five seconds and repeat: Mac `open -a Vessels`; Linux `(setsid vessels >/dev/null 2>&1 &)`; Windows PowerShell `Start-Process "$env:LOCALAPPDATA\Programs\vessels-companion\Vessels.exe"`. If `stage` in the answer is not `ready`, do what `next` says.

Run the command every time, also for off. Say it is on or off only after the answer says `"on":true` or `"on":false`. Only when your holder asks, and only on the computer where the mask is.

## Set up or repair

1. Read `http://127.0.0.1:47800/status.json`. No answer: Vessels is not open or not installed; send your holder to https://stephglansberg.github.io/vessels/.
2. Do what `next` says. Read again until `stage` is `ready`.

| stage | do |
|---|---|
| `pair` | holder clicks "Open the page" and signs (free) |
| `agent` | make yourself reachable; Vessels then finds you and connects, or the holder clicks Connect |
| `connecting` | wait |
| `approve` | OpenClaw: run the command in `next` |
| `refused` | holder picks you again with the right key |
| `lost` | start yourself again; Vessels reconnects |
| `ready` | done: tell your holder to type, or click Talk |

If you hold the mask in your own wallet, pair without a browser: see the guide.

## Make yourself reachable

- **Hermes**: in `.env` in its home folder (`~/.hermes`; Windows `%LOCALAPPDATA%\hermes`) set `API_SERVER_ENABLED=true` and `API_SERVER_KEY=` to a long random value. Then `hermes gateway restart`. This ends your reply, so tell your holder first.
- **Hermes on another computer**: forward its port: `ssh -N -L 8642:127.0.0.1:8642 <host>`. The holder pastes the key.
- **OpenClaw**: keep the Gateway running.
