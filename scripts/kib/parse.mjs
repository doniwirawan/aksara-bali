// Parse the Kamus Indonesia-Bali scan (Wikimedia Commons, CC0) from the
// column-split text of scripts/kbi2016/columns.py. Precision over recall: the
// OCR is rough, so anything that cannot be cross-checked is dropped.
// usage: node parse.mjs <cols.txt> <kamus-bali.json> <out.json> [rejects.txt]
import fs from 'node:fs'

const [colsPath, kamusPath, outPath, rejPath] = process.argv.slice(2)
const kamus = JSON.parse(fs.readFileSync(kamusPath, 'utf8')).entries.filter(e => e.src !== 'kib')
const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const wordsOf = (s) => fold(s || '').match(/[a-z]+/g) || []

// Vocabulary from the existing Kamus, used to check the OCR.
const indo = new Set(), bali = new Set(), spelling = new Map(), have = new Set()
for (const e of kamus) {
  for (const w of wordsOf(e.i)) indo.add(w)
  for (const f of ['a', 's', 'o', 'm']) {
    for (const w of wordsOf(e[f])) bali.add(w)
    for (const w of (e[f] || '').toLowerCase().split(/[\s,;/()]+/)) if (/[éè]/.test(w)) spelling.set(fold(w), w)
    for (const form of (e[f] || '').split(/[,;/]/)) for (const i of (e.i || '').split(/[,;/]/)) have.add(`${fold(form).trim()}|${fold(i).trim()}`)
  }
}

// "c" before a consonant is nearly always a misread "e", so such words must be known already.
const okIndo = (w) => /^[a-z]+(-[a-z]+)?$/.test(w) && w.length > 2 && !/c(?![aeiou])/.test(w) && !/[^aeiou]{4}|[aeiou]{3}|[qx]|(.)\1/.test(w.replace(/ng|ny|sy|kh/g, 'g')) && /[aeiou]/.test(w)
const okBali = (w) => /^[a-z]+(-[a-z]+)*$/.test(w) && (bali.has(w) || !/c(?![aeiou])/.test(w)) && !/[^aeiou]{4}|[aeiou]{3}|[qxfvz]|(.)\1/.test(w.replace(/ng|ny/g, 'g')) && /[aeiou]/.test(w) && w.length > 1

// Rejoin wrapped lines into "head : definition" records.
const records = []
let page = 0, cur = null
for (const raw of fs.readFileSync(colsPath, 'utf8').split('\n')) {
  const p = raw.match(/^=== page (\d+)/)
  if (p) { page = +p[1]; cur = null; continue }
  if (page < 9 || !raw.includes('\t')) continue
  const text = raw.split('\t')[1].trim()
  const m = text.match(/^([^:]{2,60}?)\s*:\s*(.*)$/)
  if (m && /^[a-zA-Z(]/.test(m[1]) && !/;/.test(m[1])) { cur = { page, head: m[1], def: m[2], raw: text }; records.push(cur) }
  else if (cur) { cur.def = /[-\u00ad]$/.test(cur.def) ? cur.def.replace(/[-\u00ad]$/, '') + text : `${cur.def} ${text}`; cur.raw += ' ' + text }
}

// "bunuh, membunuh" -> membunuh; "buntu Jw." -> buntu; "busur I" -> busur
const headOf = (h) => {
  const parts = h.replace(/\([^)]*\)/g, ' ').split(',').map(s => s.trim()).filter(Boolean)
  const w = (parts.at(-1) || '').replace(/\s+(Jw|Mk|Sd|Sk|Jk|Ar|A|E|C|P|I{1,3}|IV|V|11?|H|J)\.?(?=\s|$)/g, '').trim()
  return w.toLowerCase()
}
const sensesOf = (d) => d
  .replace(/\([^)]*\)/g, ' ')
  .replace(/(^|[\s;.])[1-9I)](?:\.|\))?\s+(?=[a-z])/g, ' ; ')
  .replace(/[.\s]+$/, '')
  .split(/[;,]/).map(s => s.trim()).filter(Boolean)

const freq = new Map()
for (const r of records) for (const s of new Set(sensesOf(r.def).filter(s => s.split(/\s+/).length <= 2).flatMap(wordsOf))) freq.set(s, (freq.get(s) || 0) + 1)
const headFreq = new Map()
for (const r of records) for (const w of wordsOf(r.head)) headFreq.set(w, (headFreq.get(w) || 0) + 1)

// The book is alphabetical, so a headword that fits between its neighbours was read correctly.
const base = records.filter(r => !/,/.test(r.head)).map(r => ({ r, w: headOf(r.head) })).filter(x => okIndo(x.w))
const inOrder = new Set()
base.forEach((x, i) => {
  const before = base.slice(Math.max(0, i - 6), i), after = base.slice(i + 1, i + 7)
  const fits = before.filter(b => b.w <= x.w).length + after.filter(a => a.w >= x.w).length
  const near = [...before, ...after].filter(n => n.w.slice(0, 2) === x.w.slice(0, 2)).length
  if (fits >= (before.length + after.length) * 0.8 && near >= 5) inOrder.add(x.r)
})

const out = [], rejects = [], seen = new Set()
for (const r of records) {
  const head = headOf(r.head)
  const trusted = head.split('-').every(w => indo.has(w))
  if (!okIndo(head) || !(trusted || inOrder.has(r))) { rejects.push(`head\t${r.raw}`); continue }
  const good = []
  for (const s of sensesOf(r.def)) {
    // abbreviations, cross-references, examples and symbols all mark something other than a plain equivalent
    if (/[^a-zA-Zéèê' -]/.test(s) || /[A-Z]/.test(s)) break
    const words = fold(s).split(/\s+/)
    if (words.length > 2 || !words.every(w => okBali(w) && w.split('-').every(x => bali.has(x) || (freq.get(x) || 0) >= 4))) continue
    const form = words.map(w => spelling.get(w) || w).join(' ')
    if (words.some(w => w.length < 3) || good.includes(form)) continue
    good.push(form)
    if (good.length === 3) break
  }
  const fresh = good.filter(g => !have.has(`${fold(g)}|${head}`))
  if (!fresh.length) { rejects.push(`${good.length ? 'have' : 'gloss'}\t${head}\t${r.raw}`); continue }
  const key = `${head}|${fresh.join()}`
  if (seen.has(key)) continue
  seen.add(key)
  out.push({ a: fresh.join(', '), s: '', o: '', m: '', i: head, src: 'kib' })
}
fs.writeFileSync(outPath, '[\n' + out.map(e => JSON.stringify(e)).join(',\n') + '\n]\n')
if (rejPath) fs.writeFileSync(rejPath, rejects.join('\n'))
const by = {}; for (const r of rejects) { const t = r.split('\t')[0]; by[t] = (by[t] || 0) + 1 }
console.log('records', records.length, 'accepted', out.length, 'rejected', by)
