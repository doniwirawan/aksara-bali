// Writes skills/aksara-bali/references/script.md from the /aksara chart.
// Run after editing utils/aksaraChart.js, then run zip-skill.py:  node scripts/skill-reference.mjs
import { writeFileSync } from 'node:fs'
import * as C from '../utils/aksaraChart.js'
import { FIXED_SPELLINGS } from '../packages/core/src/index.js'

const t = C.CHART_TEXT.en
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map(r => `| ${head.map((_, i) => r[i] ?? '').join(' | ')} |`)].join('\n')
const letters = ['Script', 'Reading', 'Name']
const section = (key, body) => `## ${t.sections[key][0]}\n\n${t.sections[key][1] ? `${t.sections[key][1]}\n\n` : ''}${body}\n`

writeFileSync(new URL('../skills/aksara-bali/references/script.md', import.meta.url), `# Balinese script reference

Generated from https://aksarabali.org/aksara/. Condensed from the "Aksara Bali" article on Indonesian Wikipedia (${C.WIKI}), CC BY-SA 4.0.

Use this to explain, teach and proofread. To write text, use the converter, then read the next two sections.

## Spelling rules the converter follows

| Case | Written as | Example |
|---|---|---|
| h at the end of a word | bisah ᬄ | umah: ᬉᬫᬄ |
| h inside a word, before a consonant | ᬳ with a gantungan | cihna: ᬘᬶᬳ᭄ᬦ |
| r at the end of any syllable | surang ᬃ | karma: ᬓᬃᬫ |
| ng at the end of a word | cecek ᬂ | kacang: ᬓᬘᬂ |
| ng inside a word, before a consonant | ᬗ with a gantungan | tanggal: ᬢᬗ᭄ᬕᬮ᭄ |
| ng where three letters would stack | cecek ᬂ | angklung: ᬅᬂᬓ᭄ᬮᬸᬂ |
| h or ng in both halves of a doubled word | bisah or cecek twice | cahcah: ᬘᬄᬘᬄ, cangcang: ᬘᬂᬘᬂ |
| before the endings -né and -nyané | as at the end of a word | umahné: ᬉᬫᬄᬦᬾ |
| n before c or j | ᬜ | kancing: ᬓᬜ᭄ᬘᬶᬂ |
| n after r | na rambat ᬡ | warna: ᬯᬃᬡ |

## What to check by hand

- **Words from Sanskrit and Kawi** have a spelling fixed word by word (*pasang pageh*), which modern Latin letters do not show. The converter knows only the words listed below. Others come out in plain letters: do not guess, say that the spelling needs checking. If the scholarly Latin form is known, convert that instead: ś ṣ ṭ ḍ ṇ ā ī ū and kh gh th dh ph bh are written exactly.
- **e** is always taling (é). For pepet, the e of *lemah*, type x or ě: \`lxmah\` gives ᬍᬫᬄ.
- **ia and ua** are often written with ya and wa, as in titiang ᬢᬶᬢ᭄ᬬᬂ. The converter writes a separate vowel.
- **Spaces** become an invisible zero-width space. Traditional text has none.

For a sign, a tattoo, print or a ceremony, tell the user this and have someone who writes Balinese script confirm the text.

Words with a fixed spelling: ${Object.entries(FIXED_SPELLINGS).map(([k, v]) => `${k} ${v}`).join(', ')}.

Manuscripts vary: desa is found with ᬰ and with ᬲ. Rules from I Nyoman Suwija, *Pasang Aksara Bali* (2015, http://repo.mahadewa.ac.id/id/eprint/890/), compared with 709 manuscript pages on Balinese Wikisource.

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
