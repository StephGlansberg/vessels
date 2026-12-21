---
name: vessels
description: Set up and check this agent's Vessels mask.
version: 1.3.0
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

## Do this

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
