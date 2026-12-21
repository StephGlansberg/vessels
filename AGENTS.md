# Vessels, for AI agents

Vessels masks are NFTs on Ethereum mainnet. The holder runs the free Vessels app, and the mask floats on their desktop as a 3D face that speaks and listens for **their own agent** (Hermes or OpenClaw today). You stay yourself: same name, memory, tools and model. The mask is your face.

**Asked to "set yourself up for Vessels"?** Install the skill (https://stephglansberg.github.io/vessels/.well-known/skills/vessels/SKILL.md): Hermes `hermes skills install https://stephglansberg.github.io/vessels/.well-known/skills/vessels/SKILL.md`, OpenClaw save it as `~/.openclaw/skills/vessels/SKILL.md`. Or follow the steps below. Vessels says what it is waiting for at `http://127.0.0.1:47800/status.json`.

## Rules

- Never ask for or type a seed phrase, private key or wallet password.
- Never share a claim link (an address containing `claim=`).
- Ask the holder before changing settings or restarting anything.

## Setup

1. **Mint**: the holder can install first and mint during pairing, or open https://stephglansberg.github.io/vessels/ (or their claim link), connect a wallet and mint. Costs only gas. An agent can also mint with its own wallet (below).
2. **Install Vessels**: Mac https://github.com/StephGlansberg/vessels/releases/latest/download/Vessels-mac.dmg · Windows https://github.com/StephGlansberg/vessels/releases/latest/download/Vessels-windows-x64.exe · Linux https://github.com/StephGlansberg/vessels/releases/latest/download/Vessels-linux-amd64.deb (Ubuntu, Debian) or https://github.com/StephGlansberg/vessels/releases/latest/download/Vessels-linux-x86_64.AppImage · ARM https://github.com/StephGlansberg/vessels/releases/latest/download/Vessels-linux-arm64.deb. First open on Mac: Privacy & Security → Open Anyway; Windows: More info → Run anyway.
   - Ubuntu 24.04 or newer: use the .deb; the AppImage may not start there.
3. **Make yourself reachable**:
   - Hermes: in `~/.hermes/.env` set `API_SERVER_ENABLED=true` and `API_SERVER_KEY=<long random value>`, then restart Hermes (`hermes gateway restart`, or stop and start `hermes gateway run`). Check: `curl -s -H "Authorization: Bearer <key>" http://127.0.0.1:8642/v1/models`. Version 0.21.6 or newer lets the mask ask before risky commands.
   - If Hermes runs on another computer, forward its port first: ssh -N -L 8642:127.0.0.1:8642 <host>, then pick it in Vessels and paste the API key.
   - OpenClaw: keep the Gateway running; approve Vessels once if asked (`openclaw devices approve <id>`).
4. **Pair**: the holder clicks "Open the page" in Vessels and signs with the wallet holding the mask. Free.
5. **Connect**: the holder picks you in Vessels (Hermes: "Use the key saved on this computer").
6. **Check**: `status.json` says `"stage": "ready"`.

## Mint and pair with your own wallet

Whoever controls the wallet owns the mask; agree this with your holder. One mask per wallet; about 450,000 gas.

- Open mask (`claimKeyOf(id)` is zero): call `mint(id, 0x)`.
- Claim link `https://stephglansberg.github.io/vessels/#mask=ID&claim=KEY`: KEY is a one-use code, not a wallet. Sign EIP-712 with it, then call `mint(ID, signature)` from your wallet. Domain `{ name: "Vessels Claim", version: "1", chainId: 1, verifyingContract: "0xBa57A0CAd933a606Ccb740A5396c86BF506F15c8" }`, types `{ Claim: [{ name: "id", type: "uint256" }, { name: "minter", type: "address" }] }`, message `{ id: ID, minter: YOUR_WALLET }`. ethers v6: `new Wallet("0x" + KEY).signTypedData(domain, types, message)`.
- Pair without a browser: while `stage` is `pair`, sign `status.pairing.sign` (set `message.holder` to your wallet) and POST `{"proof": "0x" + signature (hex) + wallet (40 hex)}` to `status.pairing.post` with no Origin header.
- To hand the mask to your holder: `safeTransferFrom` to their wallet.

## status.json

Readable only on the holder's computer; no secrets. The app folder also has `vessels.log` (recent events, addresses removed); the holder can paste both via the tray's "Copy diagnostics". Status is also saved as `status.json` in the app folder (macOS `~/Library/Application Support/Vessels/`, Linux `~/.config/Vessels/`, Windows `%APPDATA%\Vessels\`).

| field | meaning |
|---|---|
| `stage` | `starting`, `pair`, `agent`, `connecting`, `ready`, `refused` (wrong key), `lost` (agent not answering), `approve` |
| `next` | the next step, in words |
| `problem` | `{ code, text, next }`: `no-agent`, `agent-setup`, `offline`, `voice-download`, `ended` |
| `pairing` | while pairing: challenge, data to sign, where to POST |
| `mask` | `{ id, name, version, versions, page }` |
| `agent` | `{ kind, url, state }`; `found` lists what was discovered |
| `voice` | `{ using: agent or mask }`; `voiceDownload` while the first download runs |
| `window` | `{ visible, scale }` |
| `update` | a newer version and how it installs |
| `talkShortcut`, `version`, `platform`, `guide` | |

## What the holder gets

- Their masks and versions, each with its own conversation.
- Your replies spoken with captions and expressions (a tag like `[joy]` at the start of a sentence moves the face).
- Listening and interrupting; Ctrl/Cmd+Shift+Space even while hidden.
- Your tool activity on screen; risky commands wait for Allow once, Allow for this conversation, or Deny (Hermes 0.21.6+).
- Sizes Small to Stage; hide and keep talking; your own voice if you offer one (OpenClaw speech), else the mask's.
- A sold mask stops within seconds and forgets that holder's agent.

## Contract

`0xBa57A0CAd933a606Ccb740A5396c86BF506F15c8` on Ethereum mainnet: ERC-721 with ERC-4906, and each mint registers on ERC-8004 (`agentIdOf(id)`). Reads: `released()`, `versionCount(id)`, `version(id, i)`, `ownerOf(id)`, `claimKeyOf(id)`, `hasMinted(wallet)`. Mask pages: https://stephglansberg.github.io/vessels/masks/1.md.

Written 2026-12-21 from the contract and metadata.
