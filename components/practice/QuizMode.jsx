import React, { useState, useCallback, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { convertBalineseToLatin, convertLatinToBalinese, QUIZ_WORDS } from '../../utils/balineseConverter'
import { Check, ArrowLeft, Lock, BookOpen, Keyboard, Trophy, RotateCcw, CheckCircle, XCircle, Volume2, VolumeX, PenLine } from 'lucide-react'
import BalineseKeyboard from './BalineseKeyboard'
import QuizWordForm from './QuizWordForm'
import { apiFetch } from '../../utils/api'
import { playCorrect, playWrong, playComplete, sfxEnabled, setSfxEnabled } from '../../utils/sfx'

// Canvas answer mode for the writing quiz (webcam/MediaPipe → browser-only).
const HandGestureCanvas = dynamic(() => import('./HandGestureCanvas'), {
  ssr: false,
  loading: () => <div style={{ padding: '40px', textAlign: 'center', opacity: 0.5 }}>…</div>,
})

const PASS = 70
const STORAGE_KEY = 'aksara_quiz_best'

// Duolingo-style track: a gentle start, themed units (filtered by word
// category), review checkpoints, then difficulty-based boss levels. `diffs`
// and `cats` are optional filters (omitted = any). A level longer than its
// word pool cycles the pool in a fresh order. Progress is stored by `id`, so
// levels can be added or reordered without scrambling anyone's scores.
const LEVELS = [
  { id: 'pemula', name: 'Pemula', sub: { id: 'Kenali dasar aksara.', en: 'Learn the basics.' }, diffs: ['easy'], count: 15 },
  { id: 'angka', name: 'Angka', sub: { id: 'Bilangan dalam bahasa Bali.', en: 'Balinese numbers.' }, cats: ['Angka'], count: 15 },
  { id: 'warna', name: 'Warna', sub: { id: 'Nama-nama warna.', en: 'Colours.' }, cats: ['Warna'], count: 12 },
  { id: 'keluarga', name: 'Keluarga', sub: { id: 'Sebutan anggota keluarga.', en: 'Family members.' }, cats: ['Keluarga'], count: 15 },
  { id: 'tubuh', name: 'Tubuh', sub: { id: 'Anggota tubuh.', en: 'Parts of the body.' }, cats: ['Tubuh'], count: 18 },
  { id: 'hewan', name: 'Hewan', sub: { id: 'Hewan di sekitar kita.', en: 'Animals.' }, cats: ['Hewan'], count: 15 },
  { id: 'makanan', name: 'Makanan', sub: { id: 'Makanan dan dapur Bali.', en: 'Food and the Balinese kitchen.' }, cats: ['Makanan'], count: 15 },
  { id: 'ulangan-1', name: 'Ulangan I', sub: { id: 'Campuran semua unit sejauh ini.', en: 'Review of every unit so far.' }, cats: ['Angka', 'Warna', 'Keluarga', 'Tubuh', 'Hewan', 'Makanan'], count: 25 },
  { id: 'alam', name: 'Alam', sub: { id: 'Alam di sekitar Bali.', en: 'Nature.' }, cats: ['Alam'], count: 20 },
  { id: 'tempat', name: 'Tempat', sub: { id: 'Tempat-tempat di Bali.', en: 'Places in Bali.' }, cats: ['Tempat'], count: 12 },
  { id: 'umum', name: 'Kata Umum', sub: { id: 'Kata yang sering dipakai.', en: 'Common words.' }, cats: ['Umum'], count: 12 },
  { id: 'kerja', name: 'Kata Kerja', sub: { id: 'Kata kerja sehari-hari.', en: 'Everyday verbs.' }, cats: ['Kata kerja'], count: 18 },
  { id: 'sifat', name: 'Kata Sifat', sub: { id: 'Kata sifat sehari-hari.', en: 'Everyday adjectives.' }, cats: ['Sifat'], count: 18 },
  { id: 'waktu', name: 'Waktu & Wewaran', sub: { id: 'Kata waktu dan nama-nama hari.', en: 'Time words and day names.' }, cats: ['Waktu'], count: 15 },
  { id: 'ulangan-2', name: 'Ulangan II', sub: { id: 'Campuran tingkat menengah.', en: 'Mixed review, medium level.' }, diffs: ['easy', 'medium'], count: 30 },
  { id: 'budaya', name: 'Budaya', sub: { id: 'Seni dan budaya Bali.', en: 'Balinese arts and culture.' }, cats: ['Budaya'], count: 17 },
  { id: 'agama', name: 'Agama', sub: { id: 'Upacara dan istilah keagamaan.', en: 'Ceremonies and religious terms.' }, cats: ['Agama'], count: 25 },
  { id: 'filosofi-sastra', name: 'Filosofi & Sastra', sub: { id: 'Filosofi hidup dan sastra Bali.', en: 'Philosophy and literature.' }, cats: ['Filosofi', 'Sastra'], count: 20 },
  { id: 'master', name: 'Master', sub: { id: 'Kata-kata tingkat sulit.', en: 'The hard words.' }, diffs: ['hard'], count: 30 },
  { id: 'grandmaster', name: 'GrandMaster', sub: { id: 'Semua kata, tanpa ampun.', en: 'Every word, no mercy.' }, count: 40 },
]

// Scores were stored by level position before the track grew. Each old
// position maps to the level(s) that replaced it.
const LEGACY_LEVELS = [
  ['pemula'], ['hewan', 'makanan'], ['alam', 'tempat'], ['keluarga', 'tubuh'], ['angka', 'warna'],
  ['kerja', 'sifat'], ['waktu'], ['budaya'], ['agama'], ['filosofi-sastra'], ['master'], ['grandmaster'],
]

function migrateBest(raw) {
  const out = {}
  for (const [k, v] of Object.entries(raw || {})) {
    if (/^\d+$/.test(k)) for (const id of LEGACY_LEVELS[+k] || []) out[id] = Math.max(out[id] || 0, v)
    else out[k] = v
  }
  return out
}

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const norm = (s) => s.replace(/​/g, '').trim()

export default function QuizMode({ darkMode, locale }) {
  const lang = locale === 'en' ? 'en' : 'id'
  const tr = {
    id: {
      title: 'Quiz', subtitle: 'Taklukkan tiap level untuk membuka tingkat berikutnya.',
      reading: 'Membaca', typing: 'Menulis',
      hintRead: 'Lihat aksara, pilih bacaan Latin yang benar.',
      hintType: 'Lihat kata Latin, tulis aksaranya dengan papan aksara.',
      score: 'Score', correct: 'Benar', wrong: 'Salah',
      question: 'Soal', whichAksara: 'Aksara apa ini?', writeFor: 'Tulis aksara untuk:',
      typeHint: 'Ketik aksara di sini…', check: 'Periksa', next: 'Lanjut', seeResult: 'Lihat hasil',
      correctMsg: 'Benar!', notQuite: 'Belum tepat', answer: 'Jawaban:',
      retry: 'Ulangi', detail: 'Lihat Detail',
      allDoneTitle: 'Selamat, Kamu Berhasil Menaklukkan Semua Level dengan Luar Biasa!',
      allDoneBody: 'Kamu telah berhasil menyelesaikan semua level! Tantangan selesai, tapi kamu bisa terus berlatih untuk mengasah kemampuanmu. Terima kasih sudah terus berprestasi!',
      passTitle: (n) => `Hebat! Level ${n} selesai!`,
      passBody: (s) => `Skor kamu ${s}. Level berikutnya sudah terbuka — lanjutkan tantanganmu!`,
      failTitle: 'Belum lulus — coba lagi ya!',
      failBody: `Kamu butuh skor minimal ${PASS} untuk membuka level berikutnya. Ayo ulangi!`,
    },
    en: {
      title: 'Quiz', subtitle: 'Conquer each level to unlock the next.',
      reading: 'Reading', typing: 'Writing',
      hintRead: 'See the aksara, pick the correct Latin reading.',
      hintType: 'See the Latin word, write the aksara with the keyboard.',
      score: 'Score', correct: 'Correct', wrong: 'Wrong',
      question: 'Q', whichAksara: 'Which aksara is this?', writeFor: 'Write the aksara for:',
      typeHint: 'Type the aksara here…', check: 'Check', next: 'Next', seeResult: 'See result',
      correctMsg: 'Correct!', notQuite: 'Not quite', answer: 'Answer:',
      retry: 'Retry', detail: 'See Details',
      allDoneTitle: 'Congratulations, you conquered every level brilliantly!',
      allDoneBody: 'You finished all levels! The challenge is done, but keep practising to sharpen your skills. Thanks for keeping it up!',
      passTitle: (n) => `Great! Level ${n} done!`,
      passBody: (s) => `Your score is ${s}. The next level is unlocked — keep going!`,
      failTitle: 'Not passed — try again!',
      failBody: `You need at least ${PASS} to unlock the next level. Give it another go!`,
    },
  }
  const t = tr[lang]

  // Built-in words plus the ones contributors added.
  const [words, setWords] = useState(QUIZ_WORDS)
  useEffect(() => {
    apiFetch('/api/quiz-words').then(r => (r.ok ? r.json() : [])).then(extra => {
      const known = new Set(QUIZ_WORDS.map(w => w.latin))
      const added = extra.filter(w => !known.has(w.latin) && known.add(w.latin))
      if (added.length) setWords([...QUIZ_WORDS, ...added])
    }).catch(() => {})
  }, [])

  const [mode, setMode] = useState('reading')
  const [best, setBest] = useState({})
  const [active, setActive] = useState(null)

  const [queue, setQueue] = useState([])
  const [idx, setIdx] = useState(0)
  const [correct, setCorrect] = useState(0)

  const [options, setOptions] = useState([])
  const [selected, setSelected] = useState(null)

  const [input, setInput] = useState('')
  const [checked, setChecked] = useState(false)
  const [lastCorrect, setLastCorrect] = useState(false)
  const [writeMethod, setWriteMethod] = useState('type') // 'type' | 'draw'

  const [result, setResult] = useState(null) // {correct, score, wrong, passed, allDone, levelName}
  const [soundOn, setSoundOn] = useState(true)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) setBest(migrateBest(JSON.parse(raw)))
    } catch { /* ignore */ }
    setSoundOn(sfxEnabled())
  }, [])

  const toggleSound = () => {
    const next = !soundOn
    setSoundOn(next)
    setSfxEnabled(next)
  }

  const saveBest = (next) => {
    setBest(next)
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)) } catch { /* ignore */ }
  }

  const unlocked = (i) => i === 0 || (best[LEVELS[i - 1].id] || 0) >= PASS

  const buildOptions = useCallback((q) => {
    const others = shuffle(words.map(w => w.latin).filter(l => l !== q.latin))
    setOptions(shuffle([q.latin, ...others.slice(0, 3)]))
  }, [words])

  const startLevel = useCallback((i) => {
    const lv = LEVELS[i]
    const pool = shuffle(words.filter(w =>
      (!lv.diffs || lv.diffs.includes(w.difficulty)) &&
      (!lv.cats || lv.cats.includes(w.category))
    ))
    // Longer than the pool: keep dealing fresh shuffles, never the same word twice in a row.
    const q = []
    while (pool.length && q.length < lv.count) {
      const round = shuffle(pool)
      if (q.length && round[0] === q[q.length - 1] && round.length > 1) round.push(round.shift())
      q.push(...round.slice(0, lv.count - q.length))
    }
    setActive(i); setQueue(q); setIdx(0); setCorrect(0)
    setSelected(null); setInput(''); setChecked(false)
    if (q.length) buildOptions(q[0])
  }, [buildOptions, words])

  const answered = mode === 'reading' ? selected !== null : checked

  const answerReading = (latin) => {
    if (selected !== null) return
    setSelected(latin)
    const ok = latin === queue[idx].latin
    setLastCorrect(ok)
    if (ok) { setCorrect(c => c + 1); playCorrect() } else playWrong()
  }

  const checkTyping = () => {
    if (checked) return
    // Another spelling that reads the same is right too; texts also vary, as in desa.
    const reading = (s) => convertBalineseToLatin(norm(s))
    const ok = reading(input) === reading(convertLatinToBalinese(queue[idx].latin))
    setChecked(true); setLastCorrect(ok)
    if (ok) { setCorrect(c => c + 1); playCorrect() } else playWrong()
  }

  // The drawing canvas auto-grades and only fires this when the aksara is right.
  const onDrawSolved = () => {
    if (checked) return
    setChecked(true); setLastCorrect(true); setCorrect(c => c + 1); playCorrect()
  }

  const finish = () => {
    const total = queue.length
    const score = total === 0 ? 0 : Math.round((correct / total) * 100)
    const next = { ...best }
    const id = LEVELS[active].id
    if (score > (next[id] || 0)) next[id] = score
    saveBest(next)
    const allDone = LEVELS.every(l => (next[l.id] || 0) >= PASS)
    const passed = score >= PASS
    if (passed) playComplete(); else playWrong()
    setResult({
      correct, score, wrong: total - correct,
      passed, allDone, levelName: LEVELS[active].name,
    })
  }

  const next = () => {
    if (idx + 1 >= queue.length) { finish(); return }
    const ni = idx + 1
    setIdx(ni); setSelected(null); setInput(''); setChecked(false)
    buildOptions(queue[ni])
  }

  const closeResult = (replay) => {
    const lvl = active
    setResult(null)
    if (replay) startLevel(lvl)
    else setActive(null)
  }

  // ── Theme tokens ──
  const textColor = 'var(--ink)'
  const cardBg = 'var(--surface)'
  const border = 'var(--line)'
  const muted = darkMode ? 'var(--mute)' : 'var(--mute)'
  const blue = 'var(--accent)'
  const green = 'var(--ok)'
  const red = 'var(--danger)'

  // ── Level list ──
  if (active === null) {
    return (
      <div style={{ color: textColor, maxWidth: 600, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
          <h2 style={{ flex: 1, fontSize: 24, fontWeight: 800, margin: '0 0 4px' }}>{t.title}</h2>
          <button onClick={toggleSound} title={soundOn ? 'Mute' : 'Unmute'} aria-label="Toggle sounds"
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: muted, display: 'inline-flex', padding: 4, marginTop: 4 }}>
            {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        </div>
        <p style={{ color: muted, fontSize: 14, margin: '0 0 16px' }}>{t.subtitle}</p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 0, marginBottom: 8 }}>
          {[['reading', BookOpen, t.reading], ['typing', Keyboard, t.typing]].map(([m, Icon, label], k) => (
            <button key={m} onClick={() => setMode(m)} style={{
              display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 18px',
              border: `1px solid ${mode === m ? blue : border}`,
              borderRadius: 0,
              background: mode === m ? blue : cardBg, color: mode === m ? '#fff' : muted,
              cursor: 'pointer', fontSize: 14, fontWeight: 600,
            }}>
              <Icon size={16} /> {label}
            </button>
          ))}
        </div>
        <p style={{ textAlign: 'center', color: muted, fontSize: 12, margin: '0 0 18px' }}>
          {mode === 'reading' ? t.hintRead : t.hintType}
        </p>

        {LEVELS.map((lv, i) => {
          const open = unlocked(i)
          const b = best[lv.id] || 0
          return (
            <button key={lv.name} onClick={() => open && startLevel(i)} disabled={!open} style={{
              width: '100%', display: 'flex', alignItems: 'center', gap: 14, textAlign: 'left',
              padding: 16, marginBottom: 12, borderRadius: 0, background: cardBg,
              border: `1px solid ${border}`, cursor: open ? 'pointer' : 'default', opacity: open ? 1 : 0.6,
            }}>
              <span style={{
                width: 44, height: 44, flexShrink: 0, borderRadius: 0,
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                background: open ? 'var(--accent-tint)' : 'var(--surface-2)',
                color: open ? blue : muted, fontWeight: 800, fontSize: 18,
              }}>
                {open ? i + 1 : <Lock size={20} />}
              </span>
              <span style={{ flex: 1 }}>
                <span style={{ display: 'block', fontSize: 16, fontWeight: 700, color: textColor }}>{lv.name}</span>
                <span style={{ display: 'block', fontSize: 12, color: muted }}>{lv.sub[lang]}</span>
              </span>
              <span style={{ textAlign: 'right' }}>
                <span style={{ display: 'block', fontSize: 11, color: muted }}>{t.score}</span>
                <span style={{ display: 'block', fontSize: 18, fontWeight: 800, color: b >= PASS ? green : textColor }}>{b}</span>
              </span>
            </button>
          )
        })}
        <QuizWordForm locale={locale} />
      </div>
    )
  }

  // ── Playing ──
  const lv = LEVELS[active]
  const q = queue[idx]
  const progress = ((idx + 1) / queue.length) * 100

  return (
    <div style={{ color: textColor, maxWidth: 600, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <button onClick={() => setActive(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: textColor, padding: 0, display: 'inline-flex' }}>
          <ArrowLeft size={22} />
        </button>
        <span style={{ flex: 1, fontWeight: 800, fontSize: 16 }}>{lv.name}</span>
        <button onClick={toggleSound} title={soundOn ? 'Mute' : 'Unmute'} aria-label="Toggle sounds"
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: muted, display: 'inline-flex', padding: 4 }}>
          {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
        <span style={{ color: blue, fontWeight: 700 }}>{t.correct}: {correct}</span>
      </div>

      <div style={{ height: 6, borderRadius: 0, background: border, overflow: 'hidden', marginBottom: 14 }}>
        <div style={{ height: '100%', width: `${progress}%`, background: blue, transition: 'width 0.3s' }} />
      </div>

      <div style={{ fontSize: 13, color: muted, marginBottom: 12 }}>
        {t.question} {idx + 1}/{queue.length} · {mode === 'reading' ? t.whichAksara : t.writeFor}
      </div>

      {mode === 'reading' ? (
        <>
          <div style={{ padding: '28px 16px', borderRadius: 0, background: cardBg, border: `1px solid ${border}`, textAlign: 'center', marginBottom: 20 }}>
            <span style={{ fontFamily: '"Noto Sans Balinese", serif', fontSize: 52, color: textColor, whiteSpace: 'nowrap' }}>
              {convertLatinToBalinese(q.latin)}
            </span>
          </div>
          {options.map(opt => {
            let bg = cardBg, fg = textColor, bd = border
            if (selected !== null) {
              if (opt === q.latin) { bg = darkMode ? '#0d2d1f' : '#dcfce7'; fg = green; bd = green }
              else if (opt === selected) { bg = darkMode ? '#2d0a0a' : '#fee2e2'; fg = red; bd = red }
            }
            return (
              <button key={opt} onClick={() => answerReading(opt)} style={{
                width: '100%', textAlign: 'left', padding: '16px', marginBottom: 10, borderRadius: 0,
                background: bg, color: fg, border: `1px solid ${bd}`, cursor: 'pointer', fontSize: 16, fontWeight: 600,
              }}>{opt}</button>
            )
          })}
        </>
      ) : (
        <>
          <div style={{ padding: '20px 16px', borderRadius: 0, background: cardBg, border: `1px solid ${border}`, textAlign: 'center', marginBottom: 14 }}>
            <div style={{ fontSize: 28, fontWeight: 800, color: textColor }}>{q.latin}</div>
            {q.meaning && <div style={{ fontSize: 13, color: muted, marginTop: 4 }}>{q.meaning}</div>}
          </div>

          {/* Answer method: type with the keyboard, or draw the aksara by hand */}
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}>
            {[['type', Keyboard, lang === 'en' ? 'Type' : 'Ketik'], ['draw', PenLine, lang === 'en' ? 'Draw' : 'Gambar']].map(([m, Icon, label], k) => (
              <button key={m} onClick={() => !checked && setWriteMethod(m)} disabled={checked} style={{
                display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 18px',
                border: `1px solid ${writeMethod === m ? blue : border}`,
                borderRadius: 0,
                background: writeMethod === m ? blue : cardBg, color: writeMethod === m ? '#fff' : muted,
                cursor: checked ? 'default' : 'pointer', fontSize: 13, fontWeight: 600,
              }}><Icon size={15} /> {label}</button>
            ))}
          </div>

          {writeMethod === 'type' ? (
            <>
              <div style={{ minHeight: 60, padding: '14px 16px', marginBottom: 12, borderRadius: 0, border: `1px solid ${border}`, background: darkMode ? 'var(--surface)' : 'var(--accent-tint)' }}>
                <span style={{ fontFamily: '"Noto Sans Balinese", serif', fontSize: 28, color: textColor }}>
                  {input || <span style={{ color: muted, fontSize: 15, fontFamily: 'system-ui' }}>{t.typeHint}</span>}
                </span>
              </div>
              <div style={{ padding: 14, borderRadius: 0, border: `1px solid ${border}`, background: 'var(--surface-2)', marginBottom: 14 }}>
                <BalineseKeyboard
                  onKeyPress={(c) => !checked && setInput(p => p + c)}
                  onBackspace={() => !checked && setInput(p => { const a = [...p]; a.pop(); return a.join('') })}
                  onSpace={() => !checked && setInput(p => p + '​')}
                  onClear={() => !checked && setInput('')}
                  darkMode={darkMode}
                  locale={locale}
                />
              </div>
              {!checked && (
                <button onClick={checkTyping} disabled={!norm(input)} style={{
                  width: '100%', padding: 14, borderRadius: 0, marginBottom: 8,
                  background: norm(input) ? blue : (darkMode ? '#333' : 'var(--line)'),
                  color: norm(input) ? '#fff' : muted, border: 'none', cursor: norm(input) ? 'pointer' : 'default',
                  fontSize: 15, fontWeight: 600, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                }}><Check size={16} /> {t.check}</button>
              )}
            </>
          ) : (
            <div key={q.latin} style={{ marginBottom: 8, pointerEvents: checked ? 'none' : 'auto', opacity: checked ? 0.7 : 1 }}>
              <HandGestureCanvas
                darkMode={darkMode}
                locale={locale}
                quizMode
                referenceText={q.latin}
                referenceBalinese={convertLatinToBalinese(q.latin)}
                onSolved={onDrawSolved}
              />
            </div>
          )}
        </>
      )}

      {/* Duolingo-style feedback bar — slides up from the bottom after each answer */}
      {answered && !result && (
        <>
          <div style={{ height: 104 }} />
          <div style={{
            position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 900,
            background: lastCorrect ? (darkMode ? '#0d2d1f' : '#d7f5e3') : (darkMode ? '#2d0a0a' : '#ffe3e3'),
            borderTop: `2px solid ${lastCorrect ? green : red}`,
            boxShadow: 'none',
            animation: 'aksaraSlideUp 0.22s ease-out',
          }}>
            <div style={{ maxWidth: 600, margin: '0 auto', padding: '16px', display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{
                width: 44, height: 44, flexShrink: 0, borderRadius: 0,
                background: lastCorrect ? green : red, color: '#fff',
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {lastCorrect ? <CheckCircle size={26} /> : <XCircle size={26} />}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 800, fontSize: 16, color: lastCorrect ? green : red }}>
                  {lastCorrect ? t.correctMsg : t.notQuite}
                </div>
                {/* In writing mode always show the correct aksara (right or wrong) so
                    you can compare your writing; in reading mode only reveal on a miss. */}
                {(mode !== 'reading' || !lastCorrect) && (
                  <div style={{ fontSize: 14, color: textColor, marginTop: 2 }}>
                    {t.answer}{' '}
                    {mode === 'reading'
                      ? <b>{q.latin}</b>
                      : <span style={{ fontFamily: '"Noto Sans Balinese", serif', fontSize: 20 }}>{convertLatinToBalinese(q.latin)}</span>}
                  </div>
                )}
                {q.meaning && (
                  <div style={{ fontSize: 13, color: textColor, opacity: 0.8, marginTop: 2 }}>{q.meaning}</div>
                )}
              </div>
              <button onClick={next} style={{
                flexShrink: 0, padding: '12px 24px', borderRadius: 0,
                background: lastCorrect ? green : red, color: '#fff', border: 'none',
                cursor: 'pointer', fontSize: 15, fontWeight: 800,
              }}>{idx + 1 >= queue.length ? t.seeResult : t.next}</button>
            </div>
          </div>
        </>
      )}

      <style>{`@keyframes aksaraSlideUp{from{transform:translateY(100%)}to{transform:translateY(0)}}`}</style>

      {result && (
        <ResultModal t={t} result={result} darkMode={darkMode} onClose={closeResult} />
      )}
    </div>
  )
}

function ResultModal({ t, result, darkMode, onClose }) {
  const { correct, score, wrong, passed, allDone, levelName } = result
  const textColor = 'var(--ink)'
  const cardBg = 'var(--surface)'
  const muted = darkMode ? 'var(--mute)' : 'var(--mute)'
  const title = allDone ? t.allDoneTitle : passed ? t.passTitle(levelName) : t.failTitle
  const body = allDone ? t.allDoneBody : passed ? t.passBody(score) : t.failBody

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, zIndex: 1000 }}>
      <div style={{ maxWidth: 380, width: '100%', background: cardBg, borderRadius: 0, padding: 24, textAlign: 'center', color: textColor }}>
        <h3 style={{ fontSize: 17, fontWeight: 800, lineHeight: 1.3, margin: '0 0 16px' }}>{title}</h3>
        {passed ? <Trophy size={64} color="var(--turmeric)" /> : <RotateCcw size={64} color={muted} />}
        <p style={{ fontSize: 13, color: muted, lineHeight: 1.4, margin: '16px 0 20px' }}>{body}</p>
        <div style={{ display: 'flex', justifyContent: 'space-evenly', marginBottom: 22 }}>
          {[[CheckCircle, 'var(--ok)', correct, t.correct], [Trophy, 'var(--turmeric)', score, t.score], [XCircle, 'var(--danger)', wrong, t.wrong]].map(([Icon, color, val, label], k) => (
            <div key={k}>
              <Icon size={22} color={color} />
              <div style={{ fontSize: 18, fontWeight: 800, color: textColor }}>{val}</div>
              <div style={{ fontSize: 11, color: muted }}>{label}</div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button onClick={() => onClose(true)} style={{ flex: 1, padding: 12, borderRadius: 0, background: 'transparent', color: textColor, border: `1px solid ${darkMode ? '#444' : '#ccc'}`, cursor: 'pointer', fontWeight: 600 }}>{t.retry}</button>
          <button onClick={() => onClose(false)} style={{ flex: 1, padding: 12, borderRadius: 0, background: 'var(--accent)', color: '#fff', border: 'none', cursor: 'pointer', fontWeight: 600 }}>{t.detail}</button>
        </div>
      </div>
    </div>
  )
}
