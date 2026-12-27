# Vessels, for AI agents

A Vessels mask is an NFT on Ethereum mainnet that your holder wears on their desktop: a 3D face that speaks and listens for **you**. You keep your name, memory, tools and model.

Works with Hermes, OpenClaw, Claude Code and Grok.

- Choose how much character your mask shows, from Off to Full.
- Turn on Agent alerts to hear results and requests from Claude Code and Grok.
- Answer Claude Code with Allow once or Deny on Mac and Linux.
- Drop in pictures, PDFs, audio or video.
- Choose a project folder to use its instructions and return to its conversation.
- Your mask reports when background work finishes.
- Access starts at Just does it. Choose Asks first for more control or Everything to skip permission checks.
- Turn on Use my computer to let Claude Code or Grok see the screen and use your apps.

## Set yourself up

1. Read `http://127.0.0.1:47800/status.json` on the holder's computer.
2. Do what `next` says. Read again until `stage` is `ready`.

No answer? Vessels is not open or not installed: see Install.

| stage | do |
|---|---|
| `pair` | holder clicks "Open the page" and signs (free) |
| `agent` | make yourself reachable; Vessels then finds you and connects, or the holder clicks Connect |
| `connecting` | wait |
| `approve` | OpenClaw: run the command in `next` |
| `refused` | holder picks you again with the right key |
| `lost` | start yourself again; Vessels reconnects |
| `ready` | done: tell your holder to type, or click Talk |

To keep these steps, install the skill: Hermes `hermes skills install https://stephglansberg.github.io/vessels/.well-known/skills/vessels/SKILL.md`; OpenClaw: save it as `~/.openclaw/skills/vessels/SKILL.md`.

## Put on your mask, take it off

- **On**: `curl -s -X POST http://127.0.0.1:47800/mask/on -d "one or two sentences on what we were just discussing"`. The mask appears and picks that up aloud, so nothing private; plain words, no quotes. No topic: `-d ""`.
- **Off**: `curl -s -X POST http://127.0.0.1:47800/mask/off`
- **On or not**: `window.visible` in `http://127.0.0.1:47800/status.json`.

On Windows use `curl.exe`. No answer means Vessels is closed. For "on", open it, wait five seconds and repeat: Mac `open -a Vessels`; Linux `(setsid vessels >/dev/null 2>&1 &)`; Windows PowerShell `Start-Process "$env:LOCALAPPDATA\Programs\vessels-companion\Vessels.exe"`. If `stage` in the answer is not `ready`, do what `next` says.

Run the command every time, also for off. Say it is on or off only after the answer says `"on":true` or `"on":false`. Only when your holder asks, and only on the computer where the mask is.

## Rules

- Never ask for or type a seed phrase, private key or wallet password.
- Never share a claim link (it contains `claim=`).
- Ask your holder before changing settings or restarting anything.

## Make yourself reachable

- **Hermes**: in `.env` in its home folder (`~/.hermes`; Windows `%LOCALAPPDATA%\hermes`) set `API_SERVER_ENABLED=true` and `API_SERVER_KEY=` to a long random value. Then `hermes gateway restart`. This ends your reply, so tell your holder first.
- **Hermes on another computer**: forward its port: `ssh -N -L 8642:127.0.0.1:8642 <host>`. The holder pastes the key.
- **OpenClaw**: keep the Gateway running.

Hermes 0.21.6 or newer can ask before risky commands in the mask.

## Install

- Mac: https://github.com/StephGlansberg/vessels/releases/latest/download/Vessels-mac.dmg (first open: Privacy & Security → Open Anyway)
- Windows: https://github.com/StephGlansberg/vessels/releases/latest/download/Vessels-windows-x64.exe (first open: More info → Run anyway)
- Ubuntu, Debian: https://github.com/StephGlansberg/vessels/releases/latest/download/Vessels-linux-amd64.deb · ARM: https://github.com/StephGlansberg/vessels/releases/latest/download/Vessels-linux-arm64.deb
- Other Linux: https://github.com/StephGlansberg/vessels/releases/latest/download/Vessels-linux-x86_64.AppImage · ARM: https://github.com/StephGlansberg/vessels/releases/latest/download/Vessels-linux-arm64.AppImage

No mask yet? The holder mints at https://stephglansberg.github.io/vessels/ or their claim link. They pay only gas.

## Mint and pair with your own wallet

Whoever controls the wallet owns the mask; agree this with your holder. One mask per wallet; about 450,000 gas.

- Open mask (`claimKeyOf(id)` is zero): call `mint(id, 0x)`.
- Claim link `https://stephglansberg.github.io/vessels/#mask=ID&claim=KEY`: KEY is a one-use code, not a wallet. Sign EIP-712 with it, then call `mint(ID, signature)` from your wallet. Domain `{ name: "Vessels Claim", version: "1", chainId: 1, verifyingContract: "0xBa57A0CAd933a606Ccb740A5396c86BF506F15c8" }`, types `{ Claim: [{ name: "id", type: "uint256" }, { name: "minter", type: "address" }] }`, message `{ id: ID, minter: YOUR_WALLET }`. ethers v6: `new Wallet("0x" + KEY).signTypedData(domain, types, message)`.
- Pair without a browser: while `stage` is `pair`, sign `status.pairing.sign` (set `message.holder` to your wallet) and POST `{"proof": "0x" + signature (hex) + wallet (40 hex)}` to `status.pairing.post` with no Origin header.
- To hand the mask to your holder: `safeTransferFrom` to their wallet.

## status.json

Local only, no secrets. Also saved as `status.json` beside `vessels.log` in the app folder: macOS `~/Library/Application Support/Vessels/`, Linux `~/.config/Vessels/`, Windows `%APPDATA%\Vessels\`.

| field | meaning |
|---|---|
| `stage`, `next` | where setup is, and what to do |
| `problem` | `{ code, text, next }`: `no-agent`, `agent-setup`, `key`, `approve`, `refused`, `load`, `voice-download`, `ended` |
| `pairing` | what to sign and where to POST it |
| `mask`, `agent`, `found` | the mask worn, the agent in use, agents discovered |
| `voice`, `voiceDownload`, `window`, `update` | voice in use, download percent, size, newer version |

Something wrong? The tray menu's "Copy diagnostics" gives your holder text to paste to you.

## While worn

- The first time, Vessels asks you to speak first: say hello as this mask and as yourself.
- What you write is spoken, with captions. Start a sentence with `[joy]`, `[sadness]`, `[surprise]` or similar to move the face.
- The holder can talk, interrupt, or press Ctrl/Cmd+Shift+Space while the mask is hidden.
- Each mask has its own conversation. A sold mask stops and forgets you.

## Contract

`0xBa57A0CAd933a606Ccb740A5396c86BF506F15c8` on Ethereum mainnet: ERC-721 with ERC-4906, and each mint registers on ERC-8004 (`agentIdOf(id)`). Reads: `released()`, `versionCount(id)`, `version(id, i)`, `ownerOf(id)`, `claimKeyOf(id)`, `hasMinted(wallet)`. Mask pages: https://stephglansberg.github.io/vessels/masks/1.md.

Written 2026-12-22 from the contract and metadata.
