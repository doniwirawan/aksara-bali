// Writes skills/aksara-bali/references/script.md from the /aksara chart.
// Run after editing utils/aksaraChart.js, then run zip-skill.py:  node scripts/skill-reference.mjs
import { writeFileSync } from 'node:fs'
import * as C from '../utils/aksaraChart.js'

const t = C.CHART_TEXT.en
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map(r => `| ${head.map((_, i) => r[i] ?? '').join(' | ')} |`)].join('\n')
const letters = ['Script', 'Reading', 'Name']
const section = (key, body) => `## ${t.sections[key][0]}\n\n${t.sections[key][1] ? `${t.sections[key][1]}\n\n` : ''}${body}\n`

writeFileSync(new URL('../skills/aksara-bali/references/script.md', import.meta.url), `# Balinese script reference

Generated from https://aksarabali.org/aksara/. Condensed from the "Aksara Bali" article on Indonesian Wikipedia (${C.WIKI}), CC BY-SA 4.0.

Use this to explain, teach and proofread. To write text, use the converter, then check the result against the next section.

## Where the converter differs from the rules

The converter's output reads back correctly, but it does not apply every traditional spelling:

| Case | Converter | Traditional | Example |
|---|---|---|---|
| h at the end of a word | ᬳ᭄ | bisah ᬄ | umah: ᬉᬫᬳ᭄, traditionally ᬉᬫᬄ |
| r at the end of any syllable | ᬭ᭄ | surang ᬃ | karma: ᬓᬭ᭄ᬫ, traditionally ᬓᬃᬫ |
| ng inside a word, before a different consonant | cecek ᬂ | ᬗ᭄ with a gantungan | tanggal: ᬢᬂᬕᬮ᭄, traditionally ᬢᬗ᭄ᬕᬮ᭄ |
| n before c or j | ᬦ᭄ | ᬜ᭄ | kancing: ᬓᬦ᭄ᬘᬶᬂ, traditionally ᬓᬜ᭄ᬘᬶᬂ |
| n after r in a root word | ᬦ | na rambat ᬡ | warna: ᬯᬭ᭄ᬦ, traditionally ᬯᬃᬡ |
| Spaces | invisible zero-width space | none | |

Do not apply these blindly:

- **h inside a word stays ᬳ** and takes a gantungan: brahmana, cahya, wahyu. Only a word made of two like syllables has bisah twice: cahcah.
- **ng stays cecek** at the end of a word (kacang), in both halves of a word made of two like syllables (cangcang), and where three stacked letters would result (angklung).

## Words from Sanskrit and Kawi

Their spelling is fixed word by word (*pasang pageh*) and cannot be worked out from modern Latin letters, which leave the difference out. The converter writes the plain letters. Known cases:

| Word | Traditional | What differs |
|---|---|---|
| desa | ᬤᬾᬰ | ś |
| dharma | ᬥᬃᬫ | dh |
| artha | ᬅᬃᬣ | th |
| siwa | ᬰᬶᬯ | ś |
| wisnu | ᬯᬶᬱ᭄ᬡᬸ | ṣ and ṇ |
| buda (Buddha) | ᬩᬸᬤ᭄ᬥ | doubled; the book writes ᬩᬸᬤ᭄ᬤ |
| utara (north) | ᬉᬢ᭄ᬢᬭ | doubled t |
| segara, negara | first syllable without pepet | written sagara, nagara |

Do not guess a Sanskrit spelling that is not listed. Say that it needs checking. Manuscripts also vary: desa is found with ᬰ and with ᬲ.

Rules from I Nyoman Suwija, *Pasang Aksara Bali* (2015, http://repo.mahadewa.ac.id/id/eprint/890/), compared with 709 manuscript pages on Balinese Wikisource.

When one of these occurs in text for a sign, a tattoo, print or a ceremony, tell the user, show both forms, and have someone who writes Balinese script confirm it.

${section('wresastra', table(letters, C.WRESASTRA))}
${section('swalalita', table(letters, C.SWALALITA))}
${section('swara', table(letters, C.SWARA))}
${section('pangangge', table(letters, C.PANGANGGE))}
${section('tengenan', table(letters, C.TENGENAN))}
${section('ardhaswara', table(letters, C.ARDHASWARA))}
${section('gantungan', table(['Script', 'Reading'], C.GANTUNGAN))}
${section('angka', table(['Script', 'Digit'], C.ANGKA))}
${section('tanda', table(['Mark', 'Name', 'Use'], t.marks))}
${section('ejaan', t.rules.map(([name, text]) => `- **${name}:** ${text}`).join('\n'))}
${section('singkatan', table(['Script', 'Reading', 'Meaning'], t.abbr))}
${section('modre', table(['Script', 'Reading', 'Meaning'], t.modre))}
${section('asing', table(['Script', 'Word', 'Rule'], t.foreign))}
${section('sasak', table(['Script', 'Reading', 'Arabic'], C.SASAK))}
${section('dingdong', table(['Script', 'Note'], C.DINGDONG))}
${section('sejarah', t.history)}`)
