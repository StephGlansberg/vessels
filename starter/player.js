// Vessels starter: a mask, its own voice and its moving jaw, in one page. Your agent goes in agent.js.
// Everything runs in this browser. The voice (about 90 MB) and the hearing (about 30 MB) download once, when first used.
import { hang } from './preview.js'
import { reply, connected } from './agent.js'

const HOME = 'https://stephglansberg.github.io/vessels/'
const RECORD = new URLSearchParams(location.search).get('record') || HOME + 'masks/1.json'
const KOKORO = 'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js'
const HEARING = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1'
const $ = (id) => document.getElementById(id)
const status = (text) => { $('status').textContent = text }
const once = (make) => { let p; return () => (p ??= make().catch((e) => { p = null; throw e })) }

// The mask's own record: name, voice, speed, jaw. Its model is checked against the fingerprint in the record.
const web = (uri) => String(uri).replace(/^ipfs:\/\//, 'https://gateway.pinata.cloud/ipfs/')
const loadMask = once(async () => {
  const get = async (url) => { const r = await fetch(url); if (!r.ok) throw Error('HTTP ' + r.status); return r }
  const record = await (await get(web(RECORD))).json()
  let bytes
  for (const url of [record.mirrors?.model ?? `${HOME}versions/${record.model_sha256}.glb`, record.animation_url]) {
    try { bytes = await (await get(web(url))).arrayBuffer(); break } catch (e) { console.warn(url, e) }
  }
  if (!bytes) throw Error('The mask did not download.')
  const sum = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((b) => b.toString(16).padStart(2, '0')).join('')
  if (sum !== record.model_sha256) throw Error('This model is not the one in the record.')
  return { record, model: URL.createObjectURL(new Blob([bytes], { type: 'model/gltf-binary' })) }
})

let ctx
const wearMask = once(async () => {
  const { record, model } = await loadMask()
  return hang($('face'), ctx, model, record.mask.jaw)
})
const progress = (what) => (p) => { if (p.status === 'progress' && p.total > 1e6) status(`Getting ${what}, once: ${Math.round(p.progress)}%`) }
const getVoice = once(async () => {
  const { KokoroTTS } = await import(KOKORO)
  return KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'wasm', progress_callback: progress('the voice') })
})
const getEars = once(async () => {
  const { pipeline } = await import(HEARING)
  return pipeline('automatic-speech-recognition', 'onnx-community/moonshine-tiny-ONNX', { dtype: 'q8', device: 'wasm', progress_callback: progress('the hearing') })
})

// Split an answer into sentences, and take the [feeling] off the front of each.
const sentences = (text) => (text.match(/[^.!?]+[.!?]*["')\]]*\s*/g) || [text]).map((s) => {
  const m = s.trim().match(/^\[(\w+)\]\s*(.*)$/s)
  return m ? { feeling: m[1].toLowerCase(), words: m[2] } : { words: s.trim() }
}).filter((s) => s.words)

const history = []
let turn = null
async function answer(text) {
  turn?.abort()
  const mine = (turn = new AbortController()), { signal } = mine
  const face = await wearMask(), { record: { mask } } = await loadMask()
  face.quiet()
  face.mood('thinking')
  $('words').textContent = ''
  status('Thinking…')
  try {
    const said = String(await reply(text, history.slice(-20), { mask, signal }))
    if (signal.aborted) return
    const voice = await getVoice(), parts = sentences(said)
    const make = ({ words }) => voice.generate(words, { voice: mask.voice, speed: mask.speed ?? 1 })
    let next = parts[0] && make(parts[0])
    for (let i = 0; i < parts.length; i++) {
      status(i ? '' : 'Preparing the voice…')
      const sound = await next
      if (signal.aborted) return
      next = parts[i + 1] && make(parts[i + 1]) // made while this one is spoken
      next?.catch(() => {})
      const buffer = ctx.createBuffer(1, sound.audio.length, sound.sampling_rate)
      buffer.copyToChannel(sound.audio, 0)
      if (parts[i].feeling) face.feel(parts[i].feeling)
      $('words').textContent = parts[i].words
      status('')
      await face.speak(buffer)
      if (signal.aborted) return
    }
    history.push({ role: 'user', content: text }, { role: 'assistant', content: said })
  } catch (e) {
    if (!signal.aborted) { console.error(e); status(e.message || 'Something went wrong. Try again.') }
  } finally {
    if (turn === mine) { turn = null; face.mood('rest') }
  }
}

// Hold to talk. The words land in the box and wait for Send: speech is easily misheard.
let recorder = null, wanted = false
async function talk() {
  wanted = true
  const face = await wearMask()
  turn?.abort(); face.quiet()
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true } })
  if (!wanted) return stream.getTracks().forEach((t) => t.stop())
  const chunks = [], mic = (recorder = new MediaRecorder(stream))
  mic.ondataavailable = (e) => chunks.push(e.data)
  mic.onstop = async () => {
    stream.getTracks().forEach((t) => t.stop())
    face.mood('thinking')
    try {
      const at16k = new OfflineAudioContext(1, 1, 16000)
      const sound = await at16k.decodeAudioData(await new Blob(chunks, { type: mic.mimeType }).arrayBuffer())
      if (sound.duration < 0.3) return status('Hold the button while you speak.')
      status('Listening back…')
      const { text } = await (await getEars())(sound.getChannelData(0))
      $('say').value = text.trim()
      status(text.trim() ? 'Check the words, then send.' : 'I heard nothing. Try again.')
      $('say').focus()
    } catch (e) { console.error(e); status('I could not hear that. Try again.') } finally { face.mood('rest') }
  }
  mic.start()
  face.mood('listening')
  status('Listening…')
}
const hush = () => { wanted = false; if (recorder?.state === 'recording') recorder.stop() }

const wake = () => { ctx ??= new AudioContext(); return ctx.resume() } // a click or key press lets the browser play sound
$('form').addEventListener('submit', (e) => {
  e.preventDefault()
  const text = $('say').value.trim()
  if (!text) return
  $('say').value = ''
  wake()
  answer(text).catch((e) => status(e.message))
})
const hold = $('hold'), start = () => { wake(); talk().catch((e) => status(e.name === 'NotAllowedError' ? 'Allow the microphone to talk.' : e.message)) }
hold.addEventListener('pointerdown', (e) => { hold.setPointerCapture(e.pointerId); start() })
for (const n of ['pointerup', 'pointercancel']) hold.addEventListener(n, hush)
hold.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start() } })
hold.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') hush() })
hold.addEventListener('blur', hush)

ctx = new AudioContext() // silent until the first click
status('Hanging the mask…')
Promise.all([loadMask(), wearMask()]).then(([{ record }]) => {
  $('name').textContent = record.mask.name
  $('credit').textContent = `Mask by ${record.credits.artist}`
  $('credit').href = record.credits.source
  status(connected ? '' : 'No agent is connected yet. It says back what you type.')
  for (const b of document.querySelectorAll('button')) b.disabled = false
}, (e) => { console.error(e); status(e.message) })
