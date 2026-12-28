'use strict'

// A missing or invalid URL must never turn into a POST to the page itself.
function httpsAddress(value) {
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href
  } catch {}
  return ''
}
const settings = window.vesselsLaunch || {}
const endpoint = httpsAddress(settings.waitlistEndpoint)
const profile = httpsAddress(settings.xProfile)
const form = document.querySelector('#signup')
const statusLine = document.querySelector('#outcome')
const film = document.querySelector('#film')
const video = film.querySelector('video')

// The button only promises a waitlist once there is one.
if (endpoint) {
  document.querySelector('#cta').textContent = document.querySelector('#join-title').textContent = 'Join the waitlist'
  document.querySelector('#follow').hidden = true
  form.hidden = false
}

if (profile && new URL(profile).hostname === 'x.com') {
  const link = document.querySelector('#x-link')
  link.href = profile
  document.querySelector('#screen-name').textContent = '@' + new URL(profile).pathname.split('/')[1]
  const footer = document.querySelector('#footer-x')
  footer.href = profile
  footer.hidden = false
  link.removeAttribute('aria-disabled')
  document.querySelector('#pending').hidden = true
}

form.addEventListener('submit', async event => {
  event.preventDefault()
  const submit = form.querySelector('button')
  if (!endpoint || submit.disabled || !form.reportValidity()) return
  submit.disabled = true
  const fields = Object.fromEntries(new FormData(form))
  statusLine.textContent = 'Joining the waitlist…'
  const timeout = new AbortController()
  const timer = setTimeout(() => timeout.abort(), 15000)
  try {
    const response = await fetch(endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(fields), credentials: 'omit', redirect: 'error', signal: timeout.signal,
    })
    if (!response.ok) throw Error('Submission failed')
    form.reset()
    form.hidden = true
    statusLine.textContent = 'You’re on the waitlist. We’ll email you before the mint.'
    if (form.closest('dialog').open) statusLine.focus()
  } catch {
    statusLine.textContent = 'We couldn’t confirm your signup. Please try again later.'
  } finally {
    clearTimeout(timer)
    submit.disabled = false
  }
})

for (const link of document.querySelectorAll('[data-open]')) {
  const dialog = document.getElementById(link.dataset.open)
  link.setAttribute('aria-haspopup','dialog')
  link.addEventListener('click', event => {
    event.preventDefault()
    dialog.showModal()
    if (dialog === film) {
      video.src = link.getAttribute('href')
      if (video.textTracks[0]) video.textTracks[0].mode = 'showing'
      video.play().catch(() => {}) // native controls remain available
    }
  })
}

// The hero and the character section share one waitlist dialog.
for (const dialog of [document.querySelector('#waitlist'), film]) {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return
    const rect = dialog.getBoundingClientRect()
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close()
  })
}
film.addEventListener('close', () => {
  video.pause()
  video.removeAttribute('src')
  video.load()
})

const preference = matchMedia('(prefers-reduced-motion: reduce)')
function loadPortrait() {
  if (preference.matches || !window.WebGL2RenderingContext) return
  preference.removeEventListener('change', loadPortrait)
  import('./assets/guardian.js').catch(() => {}) // HTML still shows the same mask
}
preference.addEventListener('change', loadPortrait)
loadPortrait()
