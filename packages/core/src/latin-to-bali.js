// Latin -> Aksara Bali (Unicode U+1B00–U+1B7F), following pasang aksara as described by
// I Nyoman Suwija, Pasang Aksara Bali (2015), checked against lontar texts.
// Keep in sync with mobile-app/lib/converter.dart; test/spelling.json covers both.
import { FIXED_SPELLINGS } from './fixed-spellings.js'

const ADEG = '᭄'
const CONSONANTS = {
  k: 'ᬓ', kh: 'ᬔ', g: 'ᬕ', gh: 'ᬖ', ng: 'ᬗ', c: 'ᬘ', ch: 'ᬙ', j: 'ᬚ', jh: 'ᬛ', ny: 'ᬜ',
  ṭ: 'ᬝ', ṭh: 'ᬞ', ḍ: 'ᬟ', ḍh: 'ᬠ', ṇ: 'ᬡ', t: 'ᬢ', th: 'ᬣ', d: 'ᬤ', dh: 'ᬥ', n: 'ᬦ',
  p: 'ᬧ', ph: 'ᬨ', b: 'ᬩ', bh: 'ᬪ', m: 'ᬫ', y: 'ᬬ', r: 'ᬭ', l: 'ᬮ', w: 'ᬯ', ś: 'ᬰ', ṣ: 'ᬱ', s: 'ᬲ', h: 'ᬳ',
}
// x is pepet, the convention Balinese typing tools have used for years.
const VOWELS = { a: 'ᬅ', ā: 'ᬆ', i: 'ᬇ', ī: 'ᬈ', u: 'ᬉ', ū: 'ᬊ', e: 'ᬏ', o: 'ᬑ', x: 'ᬅᭂ' }
const SIGNS = { a: '', ā: 'ᬵ', i: 'ᬶ', ī: 'ᬷ', u: 'ᬸ', ū: 'ᬹ', e: 'ᬾ', o: 'ᭀ', x: 'ᭂ' }
const OTHER = { ' ': '\u200B', '.': '᭟', ',': '᭞', ...Object.fromEntries([...'᭐᭑᭒᭓᭔᭕᭖᭗᭘᭙'].map((d, i) => [i, d])) }
// The everyday letter for each swalalita letter.
const PLAIN = { kh: 'k', gh: 'g', ch: 'c', jh: 'j', ṭ: 't', ṭh: 't', ḍ: 'd', ḍh: 'd', ṇ: 'n', th: 't', dh: 'd', ph: 'p', bh: 'b', ś: 's', ṣ: 's' }

/** Other ways to type a sound, rewritten to the one the tables above use. */
export const LATIN_DIACRITICS = {
  é: 'e', è: 'e', ê: 'e', ě: 'x', ĕ: 'x', ö: 'x', â: 'ā', î: 'ī', û: 'ū',
  ṛ: 'rx', ṝ: 'rx', ñ: 'ny', ṅ: 'ng', ṁ: 'ng', ṃ: 'ng', ḥ: 'h', ç: 'ś', v: 'w', f: 'p',
}
const swap = (s, table) => s.replace(/./gu, (c) => table[c] ?? c)
export const normalizeDiacritics = (text) => swap(text.normalize('NFC'), LATIN_DIACRITICS)
  .replace(/^aa/, 'ā').replace(/^ii/, 'ī').replace(/^uu/, 'ū')
  .replace(/nna/g, 'ṇa').replace(/ssa/g, 'ṣa').replace(/thh/g, 'ṭh').replace(/dhh/g, 'ḍh').replace(/sh/g, 'ś')

const isVowel = (t) => t in VOWELS
const isConsonant = (t) => t in CONSONANTS
// First letters of the halves of a doubled word: cangcang, and with a nasal nyangcang.
const NASAL = { c: 'ny', s: 'ny', t: 'n', k: 'ng', p: 'm', b: 'm' }

function spell(word, plain) {
  let tokens = normalizeDiacritics(word).match(/ng|ny|[kgcjṭḍtdpb]h|./gu) || []
  if (plain) tokens = tokens.map(t => PLAIN[t] || t)
  let out = ''

  tokens.forEach((t, i) => {
    const before = tokens[i - 1], next = tokens[i + 1], after = tokens[i + 2]
    if (isVowel(t)) {
      if (!isConsonant(before)) out += VOWELS[t]
      else if (t !== 'x' || !'rl'.includes(before)) out += SIGNS[t]
      return
    }
    if (!isConsonant(t)) { out += t; return }

    // Pepet with r and l has its own letters: ra repa, la lenga; below another letter guwung macelek.
    if (next === 'x' && (t === 'r' || t === 'l')) {
      const below = out.endsWith(ADEG)
      if (t === 'r') out = below ? out.slice(0, -1) + 'ᬺ' : out + 'ᬋ'
      else out += below ? 'ᬮᭂ' : 'ᬍ'
      return
    }

    // Finals (tengenan): after a vowel, with no vowel of their own.
    if (isVowel(before) && !isVowel(next)) {
      const last = next === undefined
      const [head, twin] = [tokens[i - 2], next]
      const doubled = tokens[i + 2] === before && tokens[i + 3] === t && (twin === head || (head && NASAL[twin] === head))
      if (t === 'r') { out += 'ᬃ'; return }
      if (t === 'h' && (last || doubled)) { out += 'ᬄ'; return }
      if (t === 'ng') {
        // Inside a word nga stays a letter, unless three letters would stack: angklung.
        const stacks = isConsonant(after) && !('kg'.includes(next) && 'ryw'.includes(after))
        if (last || doubled || stacks || !isConsonant(next)) { out += 'ᬂ'; return }
      }
    }

    let letter = CONSONANTS[t]
    if (t === 'n' && ['c', 'ch', 'j', 'jh'].includes(next)) letter = 'ᬜ' // kancing
    if (t === 'n' && before === 'r' && out.endsWith('ᬃ') && !plain) letter = 'ᬡ' // na rambat: warna
    out += letter + (isVowel(next) ? '' : ADEG)
  })
  return out
}

const fixed = (word) => {
  const key = swap(word.normalize('NFC').replace(/sh/g, 's'), { é: 'e', è: 'e', ê: 'e', ě: 'e', ĕ: 'e', v: 'w' })
  return Object.hasOwn(FIXED_SPELLINGS, key) ? FIXED_SPELLINGS[key] : null
}

function convertWord(word, plain) {
  const whole = !plain && fixed(word)
  if (whole) return whole
  // The endings -né and -nyané leave the word before them as it is: umahné keeps bisah.
  const [, stem, ending] = word.match(/^(.+?)(ny?an[eé]|n[eé])$/u) || []
  if (stem && ((!plain && fixed(stem)) || /[aiueoxāīūéèěĕ](h|ng|r)$/u.test(stem))) return convertWord(stem, plain) + spell(ending, plain)
  return spell(word, plain)
}

/** Latin -> Aksara Bali. With { plain: true }, everyday letters only: no swalalita, no fixed spellings. */
export function convertLatinToBalinese(text, { plain = false } = {}) {
  if (!text) return ''
  return text.normalize('NFC').toLowerCase().trim()
    .replace(/[\p{Script=Latin}\p{M}]+|[ .,0-9]/gu, (part) => OTHER[part] ?? convertWord(part, plain))
}
