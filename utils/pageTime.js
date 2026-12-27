// How long a page is really used: the tab is visible and the visitor did something
// in the last minute. Never throws.
//
// Chrome drops requests made while leaving a page that a service worker controls, so
// each measurement also stays in sessionStorage until the server has it, and the next
// page sends it again. Its id keeps the server from counting it twice.
const IDLE = 60e3
const NEW_VISIT = 30 * 60e3 // a visit ends after this long without activity
const KEY = 'aksara-visit'
const URL = '/api/page-time/'

const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('')
let memory = null // when storage is blocked

function read() {
  try { return JSON.parse(sessionStorage.getItem(KEY)) || memory } catch { return memory }
}
function write(state) {
  memory = state
  try { sessionStorage.setItem(KEY, JSON.stringify(state)) } catch { /* blocked */ }
}

// Adds a measurement under this visit's random id, which is not tied to an account.
function add(path, seconds) {
  const now = Date.now()
  const old = read()
  const visit = old && now - old.at < NEW_VISIT ? old.visit : randomId()
  const item = { id: randomId(), visit, path, seconds }
  write({ visit, at: now, unsent: [...(old?.unsent || []), item].slice(-20) })
  return item
}

async function flush() {
  const items = read()?.unsent || []
  if (!items.length) return
  try {
    const res = await fetch(URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items }) })
    // A refused item would be refused again, so only keep them when the server had trouble.
    if (res.status >= 500) return
    const sent = new Set(items.map(i => i.id))
    const state = read()
    write({ ...state, unsent: state.unsent.filter(i => !sent.has(i.id)) })
  } catch { /* offline: the next page tries again */ }
}

// Starts timing `path`; returns { page(path), stop() }.
export function startPageTimer(path) {
  let ms = 0
  let last = Date.now()
  let active = last
  const count = () => {
    const now = Date.now()
    // The cap skips the gap after the device slept.
    if (now - active < IDLE) ms += Math.min(now - last, 2000)
    last = now
  }
  const tick = () => { if (document.visibilityState === 'visible') count(); else last = Date.now() }
  const take = () => {
    const seconds = Math.round(ms / 1000)
    if (seconds < 1) return null
    ms = 0
    return path.startsWith('/admin') ? null : add(path, seconds)
  }
  const leave = () => {
    const item = take()
    try {
      if (item) navigator.sendBeacon(URL, new Blob([JSON.stringify({ items: [item] })], { type: 'application/json' }))
    } catch { /* the next page sends it */ }
  }
  const touch = () => { active = Date.now() }
  const onVisibility = () => {
    if (document.visibilityState === 'visible') { last = Date.now(); touch(); flush(); return }
    count() // the moment before it was hidden
    leave()
  }
  const onHide = () => { tick(); leave() }
  const timer = setInterval(tick, 1000)
  const inputs = ['pointerdown', 'pointermove', 'keydown', 'scroll', 'touchmove']
  inputs.forEach(name => window.addEventListener(name, touch, { passive: true, capture: true }))
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('pagehide', onHide)
  flush()
  return {
    page(next) { tick(); take(); flush(); ms = 0; path = next; touch() },
    stop() {
      onHide()
      clearInterval(timer)
      inputs.forEach(name => window.removeEventListener(name, touch, { capture: true }))
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onHide)
    },
  }
}
