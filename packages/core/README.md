# @aksara-bali/core

Latin ⇄ Aksara Bali (Balinese script, Unicode U+1B00–U+1B7F) transliteration. No dependencies; runs in browsers and Node.

It's the engine behind [aksarabali.doniwirawan.xyz](https://aksarabali.doniwirawan.xyz).

```sh
npm i @aksara-bali/core
```

```js
import { toBali, toLatin } from '@aksara-bali/core'

toBali('om swastyastu')   // 'ᬑᬫ᭄​ᬲ᭄ᬯᬲ᭄ᬢ᭄ᬬᬲ᭄ᬢᬸ'
toLatin('ᬩᬮᬶ')            // 'bali'
```

## API

| Export | What it is |
|---|---|
| `toBali(text)` / `convertLatinToBalinese(text)` | Latin → Aksara Bali. Words are separated by U+200B, not spaces. |
| `toLatin(text)` / `convertBalineseToLatin(text)` | Aksara Bali → Latin. Unknown glyphs pass through unchanged. |
| `normalizeDiacritics(text)` | Maps ā ī ū ě ṇ ñ ś … to the plain spellings the engine reads. |
| `FIXED_SPELLINGS` | Words with a fixed traditional spelling, mostly from Sanskrit and Kawi. |
| `BALINESE_KEYBOARD` | On-screen keyboard data: consonants in hanacaraka order, vowels, numerals, and the pangangge (vowel signs). |
| `QUIZ_WORDS` | About 90 graded practice words with Indonesian/English glosses. |

## Typing conventions

- `x` or `ě` writes pepet (ᭂ): `xmbah`, `pĕpĕt`.
- `ā ī ū` write the long vowels, `ś ṣ ṭ ḍ ṇ` the Sanskrit letters.
- `v` is read as `w`, and `f` as `p`.
- Final `h`, `r` and `ng` become bisah, surang and cecek. Inside a word, `h` and `ng` before another consonant stay letters: `tanggal` is ᬢᬗ᭄ᬕᬮ᭄.
- `toBali(text, { plain: true })` uses the everyday letters only, without fixed spellings.

## Limits

The rules follow I Nyoman Suwija, *Pasang Aksara Bali* (2015), checked against manuscript texts. Words from Sanskrit and Kawi that are not in `FIXED_SPELLINGS` come out in plain letters, and `e` is always taling unless you type `x` or `ě`. Check anything official, printed or ceremonial with a teacher or a native speaker.

## Building for another script

Copy `src/latin-to-bali.js`, replace its letter tables, and adjust the rules in `spell`. The tests in `test/` record known outputs, so add your own pairs before changing the logic.

MIT © Doni Wirawan
