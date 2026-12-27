import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { toBali, toLatin, convertLatinToBalinese, QUIZ_WORDS } from '../src/index.js'

// Outputs recorded from the aksarabali.doniwirawan.xyz engine before it moved
// into this package. A change here changes what the live site writes.
const golden = JSON.parse(readFileSync(new URL('./golden.json', import.meta.url), 'utf8'))

test('Latin -> Aksara Bali matches the recorded outputs', () => {
  for (const [latin, bali] of Object.entries(golden.forward)) {
    assert.equal(toBali(latin), bali, `toBali(${JSON.stringify(latin)})`)
  }
})

test('Aksara Bali -> Latin matches the recorded outputs', () => {
  for (const [bali, latin] of Object.entries(golden.reverse)) {
    assert.equal(toLatin(bali), latin, `toLatin(${JSON.stringify(bali)})`)
  }
})

test('aliases point at the same functions', () => {
  assert.equal(toBali, convertLatinToBalinese)
})

test('every quiz word converts to script', () => {
  for (const w of QUIZ_WORDS) assert.match(toBali(w.latin), /[ᬀ-᭿]/, w.latin)
})

test('empty input stays empty', () => {
  assert.equal(toBali(''), '')
  assert.equal(toLatin(''), '')
})

test('keyboard glyphs are all Balinese codepoints', async () => {
  const { BALINESE_KEYBOARD } = await import('../src/index.js')
  const keys = [...BALINESE_KEYBOARD.groups.flatMap(g => g.keys), ...BALINESE_KEYBOARD.marks.keys]
  for (const k of keys) assert.match(k.char, /^[\u1B00-\u1B7F]+$/, k.label)
})

test('every keyboard glyph reads back as Latin', async () => {
  const { BALINESE_KEYBOARD, convertBalineseToLatin } = await import('../src/index.js')
  const { groups, marks } = BALINESE_KEYBOARD
  const text = [...groups.flatMap(g => g.keys.map(k => k.char)), ...marks.keys.map(k => 'ᬓ' + k.char)]
  for (const t of text) assert.doesNotMatch(convertBalineseToLatin(t), /[\u1B00-\u1B7F]/, t)
})

test('reads finals, pepet and syllabic letters', async () => {
  const { convertBalineseToLatin: read } = await import('../src/index.js')
  assert.equal(read('ᬓᬃᬫ'), 'karma')
  assert.equal(read('ᬭᬸᬫᬄ'), 'rumah')
  assert.equal(read('ᬋᬫᬄ'), 'remah')
  assert.equal(read('ᬍᬫᬄ'), 'lemah')
  assert.equal(read('ᬩᭂᬮᬶ'), 'beli')
  assert.equal(read('ᬒᬁ'), 'ong')
})

test('spells the example words of Pasang Aksara Bali as the book does', () => {
  const words = JSON.parse(readFileSync(new URL('./spelling.json', import.meta.url), 'utf8'))
  for (const [latin, bali] of Object.entries(words)) assert.equal(toBali(latin), bali, latin)
})

test('plain mode leaves out the Sanskrit letters', () => {
  assert.equal(toBali('dharma desa', { plain: true }), 'ᬤᬃᬫ\u200Bᬤᬾᬲ')
})
