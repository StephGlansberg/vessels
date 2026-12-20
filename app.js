// The Vessels collection page: see each released mask, mint a free one (network fee only, one per
// wallet), and pair the Vessels desktop app with your wallet. Nothing about the visitor is asked:
// the wallet, the masks it holds and the computer it runs on are all read.
import { BrowserProvider, Contract, JsonRpcProvider, Wallet, ZeroAddress, getAddress, verifyTypedData } from './ethers.js'
import { wearData } from './wear.js'
import { claimData } from './claim.js'

const $ = (id) => document.getElementById(id)
const short = (a) => a.slice(0, 6) + '…' + a.slice(-4)
const same = (a, b) => a && b && getAddress(a) === getAddress(b)
const params = () => new URLSearchParams(location.hash.slice(1))
const challenge = params().get('wear')
// The Vessels app passes its own loopback address; the proof goes straight back to it (RFC 8252).
const giveBack = (() => {
  try {
    const u = new URL(params().get('return') || '')
    return u.protocol === 'http:' && u.hostname === '127.0.0.1' && u.pathname === '/paired' && !u.search && !u.hash ? u.href : null
  } catch { return null }
})()
// A claim link (#mask=N&claim=KEY) reserves one mask for whoever opens it. The fragment never reaches
// a server; the key leaves the address bar at once and stays in this tab only, so a reload or a
// wallet switch keeps it. It signs locally, for the connected wallet, at mint.
const CLAIM = 'vessels-claim'
{
  const p = params(), key = p.get('claim')
  if (key) {
    p.delete('claim')
    if (/^(0x)?[\da-f]{64}$/i.test(key)) sessionStorage.setItem(CLAIM, JSON.stringify({ mask: Number(p.get('mask')) || 1, key: key.replace(/^(0x)?/i, '0x') }))
    history.replaceState(null, '', location.pathname + location.search + (String(p) ? '#' + p : ''))
  }
}
const claimFor = (id) => { try { const c = JSON.parse(sessionStorage.getItem(CLAIM)); return c?.mask === id ? new Wallet(c.key) : null } catch { return null } }
let cfg, reader, account, wallet, busy = false, shown = 1
const say = (t) => ($('status').textContent = t || '')

async function json(path, body) {
  const r = await fetch(path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {})
  const data = await r.json()
  if (!r.ok) throw Error(data.error || 'Request failed')
  return data
}
async function run(fn) {
  if (busy) return
  busy = true
  $('action').disabled = $('wallet').disabled = true
  try { await fn() } catch (e) { say(e.code === 'ACTION_REJECTED' ? 'Cancelled in wallet.' : e.shortMessage || e.message) }
  finally { busy = false; $('action').disabled = $('wallet').disabled = false }
}
function act(title, detail, label, fn) {
  $('title').textContent = title
  $('detail').textContent = detail
  $('action').hidden = !label
  $('action').textContent = label || ''
  $('action').onclick = () => run(fn)
}

// --- the chain: through the wallet once connected, otherwise read-only
const contract = (runner) => new Contract(cfg.address, cfg.abi, runner)
async function versionMeta(id) {
  const c = contract(reader)
  const uri = await c.version(id, (await c.versionCount(id)) - 1n)
  const key = uri.split(/[/:]/).pop().replace(/^0x/, '')
  return (await fetch('./versions/' + key + '.json')).json()
}

// --- wallet: any browser wallet. Wallets announce themselves (EIP-6963); with more than one the
// visitor picks, and the page remembers the pick. Older wallets that only set window.ethereum still work.
const WALLET = 'vessels-wallet', wallets = []
window.addEventListener('eip6963:announceProvider', (e) => { if (!wallets.some((w) => w.info.uuid === e.detail.info.uuid)) wallets.push(e.detail) })
window.dispatchEvent(new Event('eip6963:requestProvider'))
const remembered = () => wallets.find((w) => w.info.rdns === localStorage.getItem(WALLET))?.provider
  || (wallets.length <= 1 ? wallets[0]?.provider || window.ethereum : null)
function pickWallet() {
  const known = remembered()
  if (known) return known
  if (!wallets.length) throw Error('Open this page in a browser with an Ethereum wallet.')
  say('Choose your wallet.')
  return new Promise((ok) => $('walletpick').replaceChildren(...wallets.map((w) => {
    const b = document.createElement('button')
    b.append(Object.assign(document.createElement('img'), { src: w.info.icon, alt: '' }), w.info.name)
    b.onclick = () => { localStorage.setItem(WALLET, w.info.rdns); $('walletpick').hidden = true; say(''); ok(w.provider) }
    $('walletpick').hidden = false
    return b
  })))
}
let eth
async function connect() {
  if (cfg.local) {
    account = cfg.accounts[Math.min(Number(params().get('wallet') || 0), cfg.accounts.length - 1)]
  } else {
    eth = await pickWallet()
    wallet = new BrowserProvider(eth, undefined, { cacheTimeout: -1 })
    account = getAddress((await wallet.send('eth_requestAccounts', []))[0])
    if (Number((await wallet.getNetwork()).chainId) !== cfg.chainId)
      await wallet.send('wallet_switchEthereumChain', [{ chainId: '0x' + cfg.chainId.toString(16) }])
    reader = wallet
    for (const e of ['accountsChanged', 'chainChanged']) eth.on?.(e, () => location.reload())
  }
  $('wallet').textContent = short(account) + ' · Disconnect'
  $('wallet').title = 'Disconnect ' + account
  await show(shown)
}
async function disconnect() {
  if (!cfg.local) await wallet?.send('wallet_revokePermissions', [{ eth_accounts: {} }]).catch(() => {})
  localStorage.removeItem(WALLET) // the next Connect may pick another wallet
  location.reload()
}

// --- one mask
async function show(id) {
  shown = id
  $('nextsteps').hidden = true; $('download').hidden = false // shown again only for a mask this wallet holds
  for (const a of $('masks').children) a.toggleAttribute('aria-current', Number(a.dataset.id) === id)
  const c = contract(reader)
  const meta = await versionMeta(id)
  $('name').textContent = meta.mask?.name || meta.name
  $('eyebrow').textContent = 'Vessels  /  Nº ' + String(id).padStart(3, '0')
  $('art').src = './versions/' + meta.image_sha256 + '.png'
  $('art').alt = meta.mask?.name || ''
  $('source').href = meta.credits.source; $('source').textContent = meta.credits.artist
  $('agentdoc').href = 'masks/' + id + '.md' // written for agents: facts and setup, see agents.mjs
  $('license').href = meta.credits.license; $('changes').textContent = meta.credits.changes || ''
  $('identity').textContent = 'Token #' + id + ' · ' + cfg.address
  const owner = await c.ownerOf(id).catch(() => null)
  if (challenge) return pairing()
  if (owner && account && same(owner, account)) { sessionStorage.removeItem(CLAIM); act('This mask is yours', 'Three steps to wear it on your desktop:', null); return nextSteps() }
  if (owner) return act('Held by ' + short(owner), 'Each mask is one of a kind and already has a holder.', null)
  // A reserved mask mints only with its claim link; the link's key must still be the one on chain.
  const reserved = await c.claimKeyOf(id).catch(() => ZeroAddress), link = claimFor(id)
  const kept = reserved !== ZeroAddress
  if (kept && !link) return act('Kept for someone', 'This mask is reserved for the person who has its private link.', null)
  if (kept && !same(link.address, reserved)) return act('This link no longer works', 'It was replaced. Ask the person who sent it for the new one.', null)
  const lead = kept ? 'Kept for you. ' : ''
  if (!account) return act('Free to mint', lead + 'Connect a wallet to mint this mask. You pay only the network fee.', 'Connect wallet', connect)
  if (await c.hasMinted(account)) return act('Your wallet has minted its mask', 'Each wallet can mint one mask.' + (kept ? ' Connect another wallet to mint this one.' : ''), null)
  act('Free to mint', lead + 'One of a kind. Your wallet confirms one transaction and pays only the network fee.', 'Mint', () => mint(id, kept ? link : null))
}
async function mint(id, link) {
  // The claim key signs for this wallet only, here in the page; the key itself is never sent.
  const signature = link ? await link.signTypedData(...claimData(cfg, id, account)) : '0x'
  say('Confirm the mint in your wallet…')
  if (cfg.local) await json('./mint', { account, id, signature })
  else {
    const tx = await contract(await wallet.getSigner(account)).mint(id, signature)
    say('Sent · waiting for the network…')
    await tx.wait()
  }
  sessionStorage.removeItem(CLAIM)
  say('Minted. It is yours.')
  await show(id)
}

// --- pairing the desktop app: one signature that proves this wallet, for this pairing only
async function pairing() {
  if (!account) return act('Pair with Vessels', 'Connect the wallet that holds your masks.', 'Connect wallet', connect)
  const holds = (await Promise.all(cfg.masks.map(async (id) => same(await contract(reader).ownerOf(id).catch(() => null), account) && id))).filter(Boolean)
  if (!holds.length) return act('No masks in this wallet', 'Mint a mask first, or connect the wallet that holds yours.', null)
  act('Pair with Vessels', `Sign once to show the Vessels app this wallet. It can then wear your ${holds.length === 1 ? 'mask' : holds.length + ' masks'}. Nothing is sent or spent.`, 'Pair with Vessels', async () => {
    const typed = wearData(cfg, account, challenge)
    const proof = cfg.local
      ? await json('./wear', { account, challenge })
      : await (await wallet.getSigner(account)).signTypedData(...typed)
    if (!same(verifyTypedData(...typed, proof), account)) throw Error('Signature does not match this wallet.')
    const handed = proof + account.slice(2) // the signature, then the wallet it proves
    if (giveBack) return location.assign(giveBack + '#proof=' + handed)
    $('proof').value = handed
    $('proofbox').hidden = false
    say('Paste this into Vessels, or open the pairing link from the app again.')
  })
}
$('copy').onclick = () => navigator.clipboard.writeText($('proof').value).then(() => say('Copied.'))

// --- the download for this computer, read from the browser
// After a mint: the three steps, with the sentence the holder gives their own agent.
function nextSteps() {
  const guide = new URL('AGENTS.md', location.href.split('#')[0]).href
  const line = 'Set yourself up for Vessels: ' + guide
  $('ns-ask').textContent = line
  $('ns-copy').onclick = async () => { await navigator.clipboard.writeText(line); $('ns-copy').textContent = 'Copied' }
  $('ns-get').replaceChildren(...[...$('download').childNodes].map((n) => n.cloneNode(true))) // this computer's download, as step 1
  $('download').hidden = true
  $('nextsteps').hidden = false
}
function download() {
  const p = (navigator.userAgentData?.platform || navigator.platform || '').toLowerCase()
  const os = /mac/.test(p) ? 'mac' : /win/.test(p) ? 'windows' : /linux|x11/.test(p) ? 'linux' : null
  const name = { mac: 'Mac', windows: 'Windows', linux: 'Linux' }[os]
  const url = os && cfg.downloads?.[os]
  // Not yet signed by Apple, so macOS asks once. On Linux the .deb (Ubuntu, Debian, Mint, Pop!_OS)
  // keeps Chromium's sandbox working on Ubuntu 24.04; the AppImage is for other distributions.
  const small = (...parts) => { const s = document.createElement('small'); s.append(...parts); return s }
  const link = (href, text) => Object.assign(document.createElement('a'), { href, textContent: text })
  const first = {
    mac: ['First time: open it, then System Settings → Privacy & Security → Open Anyway.'],
    windows: ['Not yet signed, so the first time Windows warns you: More info → Run anyway.'],
    linux: ['For Ubuntu, Debian, Mint and Pop!_OS: open it with your software installer. ',
      ...(cfg.downloads?.linuxOther ? ['Other Linux: ', link(cfg.downloads.linuxOther, 'AppImage'), '.'] : []),
      ...(cfg.downloads?.linuxArm ? [' ARM computer: ', link(cfg.downloads.linuxArm, '.deb'), ' or ', link(cfg.downloads.linuxArmOther, 'AppImage'), '.'] : [])],
  }[os] || []
  $('download').replaceChildren(...(url
    ? [link(url, `Get Vessels for ${name}`), small(...first)]
    : [document.createTextNode(`Vessels for ${name || 'your computer'} is coming soon.`)]))
}

async function init() {
  cfg = await json('./settings.json')
  $('network').textContent = cfg.local ? 'Local rehearsal' : { 1: 'Ethereum', 11155111: 'Sepolia' }[cfg.chainId] || 'Ethereum'
  reader = cfg.local ? new JsonRpcProvider(location.origin + '/rpc', cfg.chainId, { staticNetwork: true, batchMaxCount: 1 }) : new JsonRpcProvider(cfg.rpc, cfg.chainId, { staticNetwork: true, batchMaxCount: 1 })
  // Released masks come from the chain itself.
  cfg.masks = Array.from({ length: Number(await contract(reader).released()) }, (_, i) => i + 1)
  if (!cfg.masks.length) return act('Nothing released yet', 'The first mask has not been released.', null)
  $('masks').hidden = cfg.masks.length < 2
  $('masks').replaceChildren(...cfg.masks.map((id) => Object.assign(document.createElement('a'), { href: '#mask=' + id, textContent: 'Nº ' + String(id).padStart(3, '0'), onclick: (e) => { e.preventDefault(); run(() => show(id)) } })))
  $('masks').children[0]?.dataset && [...$('masks').children].forEach((a, i) => (a.dataset.id = cfg.masks[i]))
  shown = Number(params().get('mask')) || cfg.masks[0]
  $('wallet').onclick = () => run(account ? disconnect : connect)
  download()
  await show(shown)
  // A wallet that already trusts this page connects without a click (eth_accounts never prompts).
  const known = !cfg.local && remembered()
  if (known) {
    const trusted = await known.request({ method: 'eth_accounts' }).catch(() => [])
    if (trusted?.length) await run(connect)
  }
}
init().catch((e) => say(e.message))
