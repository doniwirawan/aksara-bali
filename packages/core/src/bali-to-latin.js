// Aksara Bali -> Latin, the inverse of latin-to-bali.js, in everyday Balinese spelling:
// letters that sound alike read alike (sa saga as s, na rambat as n) and long vowels
// as short ones, because modern Latin spelling does not write the difference.
// Keep in sync with mobile-app/lib/converter.dart.

const CONSONANTS = {
  'ᬓ': 'k', 'ᬔ': 'kh', 'ᬕ': 'g', 'ᬖ': 'gh', 'ᬗ': 'ng', 'ᬘ': 'c', 'ᬙ': 'ch', 'ᬚ': 'j', 'ᬛ': 'jh', 'ᬜ': 'ny',
  'ᬝ': 't', 'ᬞ': 'th', 'ᬟ': 'd', 'ᬠ': 'dh', 'ᬡ': 'n', 'ᬢ': 't', 'ᬣ': 'th', 'ᬤ': 'd', 'ᬥ': 'dh', 'ᬦ': 'n',
  'ᬧ': 'p', 'ᬨ': 'ph', 'ᬩ': 'b', 'ᬪ': 'bh', 'ᬫ': 'm', 'ᬬ': 'y', 'ᬭ': 'r', 'ᬮ': 'l', 'ᬯ': 'w',
  'ᬰ': 's', 'ᬱ': 's', 'ᬲ': 's', 'ᬳ': 'h',
}

// Vowel signs (pangangge suara) and what replaces the inherent a.
const VOWEL_SIGNS = {
  '᭄': '', // adeg-adeg: no vowel
  'ᬵ': 'a', 'ᬶ': 'i', 'ᬷ': 'i', 'ᬸ': 'u', 'ᬹ': 'u', 'ᬾ': 'e', 'ᭀ': 'o', 'ᬿ': 'ai', 'ᭁ': 'au',
  'ᭂ': 'e', 'ᭃ': 'ö', // pepet, with tedung
  'ᬺ': 're', 'ᬻ': 'rö', 'ᬼ': 'le', 'ᬽ': 'lö', // below a letter
}

// Signs that read the same wherever they stand.
const SIGNS = {
  '\u200B': ' ', '᭟': '.', '᭞': ',', '᭝': ':', '᭠': '-',
  '᭐': '0', '᭑': '1', '᭒': '2', '᭓': '3', '᭔': '4', '᭕': '5', '᭖': '6', '᭗': '7', '᭘': '8', '᭙': '9',
  'ᬅ': 'a', 'ᬆ': 'a', 'ᬇ': 'i', 'ᬈ': 'i', 'ᬉ': 'u', 'ᬊ': 'u', 'ᬏ': 'e', 'ᬐ': 'ai', 'ᬑ': 'o', 'ᬒ': 'au',
  'ᬋ': 're', 'ᬌ': 'rö', 'ᬍ': 'le', 'ᬎ': 'lö',
  'ᬂ': 'ng', 'ᬁ': 'ng', 'ᬀ': 'om', 'ᬃ': 'r', 'ᬄ': 'h', // cecek, ulu candra, surang, bisah
}

export function convertBalineseToLatin(balineseText) {
  if (!balineseText) return ''
  // Okara is "au", except in the sacred syllable ong. A leading ᬅᭂ is a bare pepet.
  const chars = [...balineseText.normalize('NFC').replace(/ᬒᬁ/g, 'ong').replace(/ᬅᭂ/g, 'e')]
  let result = ''
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i]
    if (CONSONANTS[c]) {
      const sign = VOWEL_SIGNS[chars[i + 1]]
      // n is written nya before ca and ja: ᬓᬜ᭄ᬘᬶᬂ is kancing.
      const n = c === 'ᬜ' && chars[i + 1] === '᭄' && 'ᬘᬙᬚᬛ'.includes(chars[i + 2])
      result += (n ? 'n' : CONSONANTS[c]) + (sign ?? 'a')
      if (sign !== undefined) i++
    } else {
      // Unknown glyphs pass through so nothing silently disappears.
      result += SIGNS[c] ?? c
    }
  }
  return result
}
