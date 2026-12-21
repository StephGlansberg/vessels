// The Vessels collection page: see each released mask, mint a free one (network fee only, one per
// wallet), and pair the Vessels desktop app with your wallet. Nothing about the visitor is asked:
// the wallet, the masks it holds and the computer it runs on are all read.
import { BrowserProvider, Contract, JsonRpcProvider, Wallet, TypedDataEncoder, ZeroAddress, getAddress, verifyTypedData } from './ethers.js'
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
let cfg, reader, account, wallet, connection, provider, busy = false, shown = 1
const say = (t) => ($('status').textContent = t || '')

async function json(path, body) {
  const r = await fetch(path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {})
  const data = await r.json()
  if (!r.ok) throw Error(data.error || 'Request failed')
  return data
}
async function run(fn) {
  if (busy) return
  say('')
  busy = true
  $('switch').disabled = $('action').disabled = $('wallet').disabled = true
  try { await fn() } catch (e) { say(e.code === 'ACTION_REJECTED' || e.code === 4001 ? 'Cancelled in wallet.'
    : String(e.shortMessage || e.message || 'Wallet unavailable.').split('\n')[0].replace(/https?:\/\/\S+|[a-f0-9]{40,}/gi, '…').slice(0,120)) }
  finally {
    busy = false
    $('switch').disabled = $('wallet').disabled = false
    $('action').disabled = !$('action').onclick
  }
}
function act(title, detail, label, fn) {
  $('title').textContent = title
  $('detail').textContent = detail
  $('action').hidden = !label
  $('action').textContent = label || ''
  $('action').onclick = fn ? () => run(fn) : null
  $('action').disabled = busy || !fn
}

// Read independently of the connected wallet and its selected network.
const contract = (runner) => new Contract(cfg.address, cfg.abi, runner)
async function versionMeta(id) {
  const c = contract(reader)
  const uri = await c.version(id, (await c.versionCount(id)) - 1n)
  const key = uri.split(/[/:]/).pop().replace(/^0x/, '')
  return (await fetch('./versions/' + key + '.json')).json()
}

function resetWallet() {
  account = wallet = provider = null
  $('wallet').textContent = 'Connect'
  $('wallet').title = ''
  $('proofbox').hidden = true
  $('proof').value = ''
}
async function connect(choose = false) {
  if (cfg.local) {
    const index = Number(params().get('wallet') || 0)
    account = cfg.accounts[choose ? (cfg.accounts.indexOf(account) + 1) % cfg.accounts.length : index]
    if (!account) throw Error('Unknown test wallet.')
  } else {
    connection ??= await import('./wallet/wallet.js')
    const result = await connection.openWallet(() => location.reload())
    provider = result.provider
    account = getAddress(result.address)
    wallet = new BrowserProvider(provider, 'any', { cacheTimeout: -1 })
  }
  $('wallet').textContent = short(account) + ' · Disconnect'
  $('wallet').title = 'Disconnect'
}
async function disconnect() {
  resetWallet()
  try { await connection?.disconnectWallet() } finally { await show(shown) }
}
async function signer() {
  await connection.ensureEthereum(provider)
  return wallet.getSigner(account)
}
async function ownerOf(id) {
  try { return await contract(reader).ownerOf(id) }
  catch (e) { if (e.code === 'CALL_EXCEPTION') return null; throw e }
}
async function mintOption(id, owner = undefined) {
  if (owner === undefined ? await ownerOf(id) : owner) return { title: 'Already minted' }
  const c = contract(reader)
  const reserved = await c.claimKeyOf(id)
  const kept = reserved !== ZeroAddress
  const link = kept && claimFor(id)
  if (kept && !link) return { title: 'Reserved', detail: 'Open your private link in this tab.' }
  if (kept && !same(link.address, reserved)) return { title: 'This link no longer works', detail: 'Ask for a new link.' }
  if (account && await c.hasMinted(account)) return { title: 'One mask per wallet' }
  return { available: true, link, detail: (kept ? 'Kept for you. ' : '') + 'Network fee only.' }
}

// --- hear it speak: before any wallet, the mask in 3D saying one line in its own voice
let audio = null, face = null, faceOf = 0
function clearFace() {
  face?.remove(); face = null; faceOf = 0
  $('face').hidden = true
  $('art').style.visibility = ''
}
async function hear(id, meta) {
  const button = $('hear')
  button.disabled = true
  button.textContent = 'Waking…'
  try {
    audio ??= new AudioContext()
    await audio.resume()
    const [{ hang }, line] = await Promise.all([import('./preview.js'),
      fetch('./voices/' + id + '.mp3').then((r) => { if (!r.ok) throw Error('HTTP ' + r.status); return r.arrayBuffer() }).then((b) => audio.decodeAudioData(b))])
    if (faceOf !== id) {
      clearFace()
      $('face').hidden = false
      const hung = await hang($('face'), audio, './versions/' + meta.model_sha256 + '.glb', meta.mask?.jaw)
      if (shown !== id) return hung.remove()
      face = hung; faceOf = id
      $('art').style.visibility = 'hidden'
    }
    button.textContent = 'Speaking…'
    await face.speak(line)
  } catch (e) {
    console.warn('preview', e)
    if (shown === id) { clearFace(); button.hidden = true; say('This browser can’t show the 3D mask.') }
  } finally {
    button.disabled = false
    button.textContent = 'Hear it speak'
  }
}

// --- one mask
async function show(id) {
  shown = id
  if (faceOf && faceOf !== id) clearFace()
  $('switch').hidden = true
  $('proofbox').hidden = true
  $('nextsteps').hidden = true; $('download').hidden = false // shown again only for a mask this wallet holds
  for (const a of $('masks').children) a.toggleAttribute('aria-current', Number(a.dataset.id) === id)
  const meta = await versionMeta(id)
  $('name').textContent = meta.mask?.name || meta.name
  $('eyebrow').textContent = 'Nº ' + String(id).padStart(3, '0')
  $('art').src = './versions/' + meta.image_sha256 + '.png'
  $('art').alt = meta.mask?.name || ''
  $('hear').hidden = !cfg.voices?.includes(id)
  $('hear').onclick = () => hear(id, meta)
  $('source').href = meta.credits.source; $('source').textContent = meta.credits.artist
  $('agentdoc').href = 'masks/' + id + '.md' // written for agents: facts and setup, see agents.mjs
  $('license').href = meta.credits.license; $('changes').textContent = meta.credits.changes || ''
  $('identity').textContent = 'Token #' + id + ' · ' + cfg.address
  if (challenge) return pairing(id)
  const owner = await ownerOf(id)
  if (same(owner, account)) { clearClaim(id); act('This mask is yours', '', null); return nextSteps() }
  if (owner) return act('Held by ' + short(owner), '', null)
  const option = await mintOption(id, owner)
  if (!option.available) return act(option.title, option.detail || '', null)
  act('Free to mint', option.detail, 'Mint', () => mint(id))
}
function clearClaim(id) {
  if (claimFor(id)) sessionStorage.removeItem(CLAIM)
}
async function mint(id) {
  if (!account) await connect()
  const { available, link } = await mintOption(id)
  if (!available) return show(id)
  // The claim key signs for this wallet only, here in the page; the key itself is never sent.
  const signature = link ? await link.signTypedData(...claimData(cfg, id, account)) : '0x'
  say('Confirm the mint in your wallet…')
  if (cfg.local) await json('./mint', { account, id, signature })
  else {
    const tx = await contract(await signer()).mint(id, signature)
    say('Sent · waiting for the network…')
    await tx.wait()
  }
  clearClaim(id)
  say('Minted.')
  if (challenge) {
    act('Pair with Vessels', 'Sign once. Free.', 'Pair', signPair)
    $('switch').hidden = true
    return signPair()
  }
  await show(id)
}

// --- pairing the desktop app: one signature that proves this wallet, for this pairing only
async function pairing(id, continuePair = false) {
  if (!account) return act('Pair with Vessels', '', 'Pair', async () => {
    await connect()
    await pairing(id, true)
  })
  const holds = (await contract(reader).balanceOf(account)) > 0n
  if (holds) {
    $('switch').hidden = true
    act('Pair with Vessels', 'Sign once. Free.', 'Pair', signPair)
    if (continuePair) await signPair()
    return
  }
  const option = await mintOption(id)
  act('No mask in this wallet', option.detail || option.title, 'Mint', option.available ? () => mint(id) : null)
  $('switch').hidden = false
}
$('switch').onclick = () => run(async () => {
  if (!cfg.local) await disconnect()
  await connect(true)
  await show(shown)
})

async function signPair() {
  const typed = wearData(cfg, account, challenge)
  say('Sign in your wallet.')
  const proof = cfg.local ? await json('./wear', { account, challenge }) : await (await signer()).signTypedData(...typed)
  let valid = false
  try { valid = same(verifyTypedData(...typed, proof), account) } catch {}
  if (!valid && !cfg.local) {
    const smart = new Contract(account, ['function isValidSignature(bytes32,bytes) view returns (bytes4)'], reader)
    valid = await smart.isValidSignature(TypedDataEncoder.hash(...typed), proof) === '0x1626ba7e'
  }
  if (!valid) throw Error('Signature does not match this wallet.')
  const handed = proof + account.slice(2)
  if (giveBack) return location.assign(giveBack + '#proof=' + handed)
  $('proof').value = handed
  $('proofbox').hidden = false
  say('Paste it into Vessels, under “Trouble?”.')
}
$('copy').onclick = () => run(async () => { await navigator.clipboard.writeText($('proof').value); say('Copied.') })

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
    mac: ['First open: Privacy & Security → Open Anyway.'],
    windows: ['First open: More info → Run anyway.'],
    linux: ['Ubuntu, Debian: open with your software installer. ',
      ...(cfg.downloads?.linuxOther ? ['Other: ', link(cfg.downloads.linuxOther, 'AppImage'), '.'] : []),
      ...(cfg.downloads?.linuxArm ? [' ARM: ', link(cfg.downloads.linuxArm, '.deb'), '.'] : [])],
  }[os] || []
  $('download').replaceChildren(...(url
    ? [link(url, `Get Vessels for ${name}`), small(...first)]
    : []))
}

async function init() {
  cfg = await json('./settings.json')
  if (!cfg.local && cfg.chainId !== 1) throw Error('Ethereum mainnet required.')
  $('network').textContent = cfg.local ? 'Local rehearsal' : 'Ethereum'
  reader = cfg.local ? new JsonRpcProvider(location.origin + '/rpc', cfg.chainId, { staticNetwork: true, batchMaxCount: 1 }) : new JsonRpcProvider(cfg.rpc, cfg.chainId, { staticNetwork: true, batchMaxCount: 1 })
  // Released masks come from the chain itself.
  cfg.masks = Array.from({ length: Number(await contract(reader).released()) }, (_, i) => i + 1)
  if (!cfg.masks.length) return act('Nothing released yet', 'The first mask has not been released.', null)
  $('masks').hidden = cfg.masks.length < 2
  $('masks').replaceChildren(...cfg.masks.map((id) => Object.assign(document.createElement('a'), { href: '#mask=' + id, textContent: 'Nº ' + String(id).padStart(3, '0'), onclick: (e) => { e.preventDefault(); run(() => show(id)) } })))
  $('masks').children[0]?.dataset && [...$('masks').children].forEach((a, i) => (a.dataset.id = cfg.masks[i]))
  const requested = Number(params().get('mask')) || (challenge && cfg.masks.find(claimFor))
  shown = cfg.masks.includes(requested) ? requested : cfg.masks[0]
  $('wallet').onclick = () => run(async () => {
    if (account) return disconnect()
    await connect()
    await show(shown)
  })
  download()
  await show(shown)
  $('wallet').disabled = false
}
init().catch((e) => say(e.shortMessage || e.message))
