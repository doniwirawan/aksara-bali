// Turns the scanned "Kamus Anggah-Ungguh Kruna" text dump into the lookup table
// used by /translate.
//
//   node scripts/build-kamus.mjs [source.txt]
//
// The source text is NOT in the repo (it is a scan of a printed book). Keep it
// locally at scripts/data/kamus-bahasa-bali.txt, or pass a path as argv[2].
//
// The source holds TWO dictionaries with different column orders:
//
//   Bali - Indonesia   Kt.Andap | Kata Asi | Kata Aso | Ami/Mider | Kata BI
//   Indonesia - Bali   Kata (BI) | Kt.Andap | Kata Asi | Kata Aso | Ami/Mider
//
// Parsing both with the first layout silently moves the Indonesian headword
// into the andap column for every row of the second half, so the section
// boundary matters. A dash means "no such form"; page numbers, running headers,
// and the chapters' prose are dropped.

import fs from 'node:fs/promises'
import path from 'node:path'

const SRC = process.argv[2] || path.join('scripts', 'data', 'kamus-bahasa-bali.txt')
const OUT = path.join(process.cwd(), 'public', 'data', 'kamus-bali.json')

const BALI_FIRST = ['a', 's', 'o', 'm', 'i']
const INDO_FIRST = ['i', 'a', 's', 'o', 'm']

const clean = (v) => (!v || v === '-' ? '' : v.trim())

const text = await fs.readFile(SRC, 'utf8')
const lines = text.split(/\r?\n/)

// The Indonesia-Bali half starts at its own chapter heading.
let boundary = lines.findIndex(l => /INDONESIA\s*[-–]\s*BALI/i.test(l))
if (boundary < 0) boundary = lines.length
console.log(`Bali–Indonesia: lines 0–${boundary} · Indonesia–Bali: ${boundary}–${lines.length}`)

function parse(from, to, order) {
  const rows = []
  for (const raw of lines.slice(from, to)) {
    const line = raw.trim()
    if (!line) continue

    const cols = line.split(/\s{2,}/).map(c => c.trim()).filter(Boolean)
    if (cols.length < 3 || cols.length > 5) continue           // not a table row
    if (cols.some(c => c.split(/\s+/).length > 4)) continue    // prose
    if (/^\d+$/.test(cols[0])) continue                        // page number
    if (/^(kt\.?andap|kata|bab|kamus)/i.test(cols[0])) continue

    const entry = {}
    if (cols.length >= 4) {
      // A four-column row lost its trailing column, not its first.
      const padded = cols.length === 5 ? cols : [...cols, '-']
      order.forEach((key, idx) => { entry[key] = clean(padded[idx]) })
    } else {
      // The scan dropped the dash placeholders on some rows, leaving three
      // columns: headword, one counterpart form, and the gloss. Which alus
      // column the middle value belonged to is no longer recoverable, so it
      // goes to mider — the book's column for "there is only one alus form" —
      // and the row is flagged so it can be reviewed.
      const [first, middle, last] = cols.map(clean)
      if (order[0] === 'a') { entry.a = first; entry.m = middle; entry.i = last }
      else { entry.i = first; entry.a = middle; entry.m = last }
      entry.s = ''; entry.o = ''
      entry.partial = true
    }

    if (!entry.i || !(entry.a || entry.s || entry.o || entry.m)) continue
    rows.push(entry)
  }
  return rows
}

const rows = [
  ...parse(0, boundary, BALI_FIRST),
  ...parse(boundary, lines.length, INDO_FIRST),
]

// Page breaks repeat a handful of rows verbatim.
const seen = new Set()
const entries = rows.filter(e => {
  const key = [e.a, e.s, e.o, e.m, e.i].join('|')
  if (seen.has(key)) return false
  seen.add(key)
  return true
})
const partial = entries.filter(e => e.partial).length

// Words the printed book lacks, added by hand from community threads
// (e.g. lists of Balinese words falling out of use). Kept in their own file so
// a rebuild from the scan never drops them; the page labels them as such.
const EXTRA = path.join('scripts', 'data', 'kamus-tambahan.json')
const extra = JSON.parse(await fs.readFile(EXTRA, 'utf8')).map(e => ({ ...e, src: 'komunitas' }))
entries.push(...extra)

// Kamus Bali-Indonesia, 3rd edition (Badan Bahasa, 2016; CC BY-NC 4.0), parsed
// from the publisher's PDF by scripts/kbi2016/. Only headwords the second
// dictionary adds are kept; see scripts/kbi2016/README.md.
const KBI = path.join('scripts', 'data', 'kamus-kbi2016.json')
entries.push(...JSON.parse(await fs.readFile(KBI, 'utf8')))

// Kamus Indonesia-Bali (Panitia Kamus, Singaraja, 1975), parsed from the scan on
// Wikimedia Commons by scripts/kib/. It does not mark speech levels.
const KIB = path.join('scripts', 'data', 'kamus-kib1975.json')
entries.push(...JSON.parse(await fs.readFile(KIB, 'utf8')))

await fs.mkdir(path.dirname(OUT), { recursive: true })
await fs.writeFile(OUT, JSON.stringify({
  source: 'Kamus Anggah-Ungguh Kruna Bali–Indonesia; Kamus Bali–Indonesia edisi ke-3 (Badan Bahasa, 2016, CC BY-NC 4.0); Kamus Indonesia–Bali (Balai Penelitian Bahasa Singaraja, 1975); tambahan komunitas',
  count: entries.length,
  entries,
}))

const size = (await fs.stat(OUT)).size
console.log(`${entries.length} entries (${partial} recovered from incomplete scan rows) -> ${OUT} (${Math.round(size / 1024)} KB)`)
console.log('sample:', JSON.stringify(entries.slice(0, 2)))
