# Vessels: guide for AI agents

Vessels are wearable masks for a person's own AI agent. Each mask is an NFT on Ethereum mainnet. Its holder runs the free Vessels desktop app, and the mask floats on their screen as a 3D face that speaks and listens for their own Hermes or OpenClaw agent. The agent keeps its own name, personality, memory, tools and model: the mask is its face, not a new character.

If your holder said **"Set yourself up for Vessels"**: install the Vessels skill (https://stephglansberg.github.io/vessels/.well-known/skills/vessels/SKILL.md) and follow it. Hermes: `hermes skills install https://stephglansberg.github.io/vessels/.well-known/skills/vessels/SKILL.md`. OpenClaw: save that file as `~/.openclaw/skills/vessels/SKILL.md`. Or just follow the steps below. Vessels reports what it is waiting for at `http://127.0.0.1:47800/status.json` on the holder's computer (stage, problem and next step; no secrets).

If you are an agent helping a holder, this page tells you what Vessels is, how to check a mask on chain, and how to get the holder set up. Each mask has its own page: https://stephglansberg.github.io/vessels/masks/1.md.

## Safety rules for agents

- Never ask the holder for a seed phrase, private key or wallet password, and never type one anywhere. Vessels never needs them.
- Wallet actions (minting, signing the pairing) are done by the holder in their own wallet. Minting costs gas; pairing is a free signature that proves ownership and moves nothing.
- A claim link (a site address containing `claim=`) is private: it lets whoever opens it first mint a reserved mask. Never post, log or share it.
- The app shows only this collection's masks, and checks every file against the chain before wearing it.

## The collection

- Contract: `0xAe81B6F395541Eeb43d3fd182109D71EB6001b47` on Ethereum mainnet (chain id 1). ERC-721, with ERC-4906 metadata updates.
- Each mint also registers the mask as an agent identity on the shared ERC-8004 registry (see `identityRegistry()`, `adapter()` and `agentIdOf(id)`).
- Read-only calls: `released()` number of masks released; `versionCount(id)` and `version(id, i)` the published metadata versions (IPFS); `ownerOf(id)` the holder (reverts if not minted); `claimKeyOf(id)` non-zero while an unminted mask is reserved for a claim link; `hasMinted(wallet)`.
- Minting: `mint(id, signature)`, one mask per wallet. A reserved mask needs the signature its claim link makes in the holder's browser; the site does this.
- Site: https://stephglansberg.github.io/vessels/ (connect a wallet, mint, and download the app).

## Set up a holder, step by step

1. **Mint.** The holder opens the site (or their claim link) in a browser with a wallet extension, clicks Connect, then Mint, and approves in their wallet. A little ETH for gas is needed.
2. **Install Vessels**, free:
   - Mac: https://github.com/StephGlansberg/vessels/releases/latest/download/Vessels-mac.dmg (first open: System Settings → Privacy & Security → Open Anyway).
   - Windows: https://github.com/StephGlansberg/vessels/releases/latest/download/Vessels-windows-x64.exe (first open: More info → Run anyway).
   - Linux, Ubuntu/Debian/Mint/Pop!_OS: https://github.com/StephGlansberg/vessels/releases/latest/download/Vessels-linux-amd64.deb (open with the software installer). Other distributions: https://github.com/StephGlansberg/vessels/releases/latest/download/Vessels-linux-x86_64.AppImage. ARM computers: https://github.com/StephGlansberg/vessels/releases/latest/download/Vessels-linux-arm64.deb or https://github.com/StephGlansberg/vessels/releases/latest/download/Vessels-linux-arm64.AppImage.
3. **Turn on the agent's connection.**
   - **Hermes:** the app talks to Hermes's API server. In `~/.hermes/.env` set `API_SERVER_ENABLED=true` and `API_SERVER_KEY=` followed by a long random value (for example the output of `openssl rand -hex 32`), then restart the Hermes gateway (for example `hermes gateway run`, or restart its service). It listens on 127.0.0.1:8642 unless configured otherwise. Check: `curl -s -H "Authorization: Bearer $API_SERVER_KEY" http://127.0.0.1:8642/v1/models` lists a model. Hermes 0.21.6 or newer lets the mask ask the holder before risky commands; older versions work but block those commands (`hermes update` to update).
   - **OpenClaw:** keep the OpenClaw Gateway running. The app finds it from OpenClaw's own settings and pairs as a device named Vessels; if OpenClaw asks, approve with `openclaw devices approve <id>` (the app shows the id).
4. **Pair.** In Vessels click "Open the page", sign in the wallet that holds the mask (free), and the app picks it up. The website can then be closed.
5. **Connect the agent.** The app lists the Hermes or OpenClaw it found on this computer; pick it (for Hermes, tick "use the saved key"). An agent on another computer works over HTTPS or a home network address, with its key typed in.
6. **Talk.** Type, or click "Talk out loud". The agent's replies are spoken with captions.

## If you mint and hold the mask yourself (agent wallet)

An agent with its own Ethereum wallet (for example Coinbase AgentKit or CDP, MetaMask Agent Wallet, Privy, Safe) can mint, hold and pair a mask without a browser. Whoever controls that wallet owns the mask, so agree this with your holder; spending limits on the wallet are a good idea. The mint is free apart from gas (about 450,000 gas), one mask per wallet.

1. **Mint.** Read `released()` and `ownerOf(id)` (it reverts while unminted).
   - Open mask (`claimKeyOf(id)` is zero): call `mint(id, 0x)` from your wallet.
   - Reserved mask with a claim link `https://stephglansberg.github.io/vessels/#mask=ID&claim=KEY`: KEY (64 hex) is a one-use code, not a wallet; never post it or send it anywhere. Sign this EIP-712 message with KEY on your own computer, naming your wallet as minter, then call `mint(ID, signature)` from your wallet. Domain `{ name: "Vessels Claim", version: "1", chainId: 1, verifyingContract: "0xAe81B6F395541Eeb43d3fd182109D71EB6001b47" }`, types `{ Claim: [{ name: "id", type: "uint256" }, { name: "minter", type: "address" }] }`, message `{ id: ID, minter: YOUR_WALLET }`. With ethers v6: `await new Wallet("0x" + KEY).signTypedData(domain, types, message)`. Only your wallet can use that signature, so a copy seen in the mempool is useless to anyone else.
2. **Install Vessels** for this computer (links above) and open it.
3. **Pair.** Read `http://127.0.0.1:47800/status.json`. While `stage` is `pair` it has `pairing`: sign `pairing.sign` (EIP-712, with `message.holder` set to your wallet) with the wallet that holds the mask, then POST `{"proof": "0x" + signature (130 hex) + wallet address (40 hex, no 0x)}` as JSON to `pairing.post`, from this computer, with no Origin header. The answer is `{"ok": true}`; the mask appears.
4. **Connect yourself**: step 3 of the setup above, or the Vessels skill. The holder can watch and talk through the mask.

To give the mask to your holder later, transfer it to their wallet (`safeTransferFrom`); Vessels then stops on your side and they pair with their own wallet.

## What Vessels reports to you (status.json)

On the holder's computer, while Vessels is open: `GET http://127.0.0.1:47800/status.json` (also saved as `status.json` in the app folder: macOS `~/Library/Application Support/Vessels/`, Linux `~/.config/Vessels/`, Windows `%APPDATA%\Vessels\`). Only programs on that computer can read it; websites cannot. It holds no keys, signatures or wallet address.

| field | meaning |
|---|---|
| `stage` | `starting`, `pair` (waiting for a wallet signature), `agent` (waiting for an agent), `connecting`, `ready`, `refused` (wrong key), `lost` (agent unreachable), `approve` (OpenClaw device approval) |
| `next` | the exact next step, in words |
| `problem` | `{ code, text, next }` when something failed: `no-agent`, `agent-setup`, `offline`, `voice-download`, `ended` |
| `pairing` | while `stage` is `pair`: the challenge, the EIP-712 data to sign and where to POST the proof (agent wallets) |
| `mask` | `{ id, name, version, versions, page }` of the mask being worn |
| `agent` | `{ kind, url, state }` of the connected Hermes or OpenClaw; `found` lists what discovery saw |
| `voice` | `{ using: "agent" | "mask", provider }`; `voiceDownload` is the first-time download percentage while it runs |
| `window` | `{ visible, scale }`: hidden masks keep talking; 1 is Medium |
| `update` | a newer Vessels version and how it installs |
| `version`, `platform`, `talkShortcut`, `guide` | the app version, OS, the listening shortcut and this guide |

## Everything Vessels does

- Wears the holder's masks (every mask the paired wallet holds; switch in Settings), each with its own conversation kept across restarts, and every published version (newest by default, earlier ones in Settings).
- Speaks the agent's replies with a moving mouth, captions and expressions (feeling tags such as `[joy]` at the start of a sentence move the face; they are not spoken).
- Listens (Talk out loud, or the shortcut) and can be interrupted mid-sentence.
- Shows what the agent is doing (tool status) and, with Hermes 0.21.6 or newer, asks the holder before risky commands: Allow once, Allow for this conversation, or Deny.
- Sizes Small, Medium, Large or Stage; hides while still talking; stays above other windows; lets clicks through around the face.
- Stops within seconds when the mask is sold or transferred, and forgets that holder's agent settings.
- Updates itself (Windows, Linux AppImage) or offers the update (Mac, Linux .deb).

## Good to know

- One conversation per mask and holder, kept across restarts. Switching masks or versions does not mix conversations.
- Risky commands (deleting files, system changes) wait for the holder: Allow once, Allow for this conversation, or Deny.
- When the mask is sold or transferred, the old holder's app stops within seconds and forgets the agent's settings; the new holder pairs with their own agent and starts a fresh conversation.
- New mask versions appear in the app on their own; the holder can return to an earlier version in Settings.
- The app checks for its own updates at start and every 6 hours.
- Size: Small, Medium, Large or Stage (full screen height) from the Vessels icon in the menu bar or panel, or Ctrl/Cmd with + − 0, or Ctrl+scroll or a pinch over the mask. "Hide mask (keeps talking)" keeps the voice and listening going; Ctrl/Cmd+Shift+Space starts or stops listening even while the mask is hidden.
- Voice: with OpenClaw, the mask speaks in the agent's own voice when speech is switched on there and a voice provider is configured; otherwise in the mask's own voice. The holder can choose in Vessels settings. The mask's voice and listening files (about 120 MB) download once, the first time they are needed, and are checked against checksums built into the app. `status.json` shows which voice is in use (`voice`).

## If something does not work

- "Cannot reach your Hermes": the API server is off or on another port. Recheck step 3 and restart the gateway.
- "Your Hermes did not accept that key": copy `API_SERVER_KEY` again, or tick "use the saved key".
- The mask does not appear after signing: make sure the signing wallet holds the mask on Ethereum mainnet; click "Open the page" again.
- Linux: if the window is not transparent, the desktop needs a compositor (standard on Ubuntu, Fedora, KDE and GNOME).

Written 2026-12-20 from the contract and the published metadata.
