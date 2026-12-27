// Pronunciation. Letters are recorded clips; free text uses the browser's own
// speech with an Indonesian (or closely related) voice, never an English one.

export function canSpeak() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

// Balinese first, then the languages whose spelling reads Balinese correctly.
const LANGS = ['ban', 'id', 'jv', 'su', 'ms']

// Chrome and Edge load voices late: getVoices() is often [] until 'voiceschanged'.
function loadVoices() {
  const synth = window.speechSynthesis
  const now = synth.getVoices()
  if (now.length) return Promise.resolve(now)
  return new Promise((resolve) => {
    const done = () => resolve(synth.getVoices())
    synth.addEventListener?.('voiceschanged', done, { once: true })
    setTimeout(done, 1000)
  })
}

function pickVoice(voices) {
  for (const lang of LANGS) {
    const match = voices.filter(v => v.lang?.toLowerCase().split(/[-_]/)[0] === lang)
    // Cloud voices sound far more natural than the local ones.
    if (match.length) return match.find(v => /google|online|natural/i.test(v.name)) || match[0]
  }
  return null
}

// Reads Latin-spelled Balinese aloud. Resolves false when the device has no suitable voice.
export async function speak(text) {
  if (!canSpeak() || !text) return false
  const synth = window.speechSynthesis
  const voice = pickVoice(await loadVoices())
  if (!voice) return false
  synth.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.voice = voice
  u.lang = voice.lang
  u.rate = 0.9
  synth.speak(u)
  return true
}

// Raise when clips change: the service worker keeps old addresses for good.
const CLIPS = 2

// Plays the clip of one letter, vowel or digit (public/audio/aksara, see scripts/audio).
let clip = null
export function playAksara(name) {
  clip?.pause()
  clip = new Audio(`/audio/aksara/${name}.mp3?v=${CLIPS}`)
  clip.play().catch(() => speak(name))
}
