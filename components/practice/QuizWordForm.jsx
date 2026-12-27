import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { postJson } from '../../utils/api'
import { responseError } from '../../utils/errors'
import { convertLatinToBalinese } from '../../utils/balineseConverter'
import { DIFFICULTIES, QUIZ_CATEGORIES } from '../../utils/quizCategories'

const T = {
  id: {
    open: 'Tambah kata kuis', lede: 'Punya kata yang layak masuk kuis? Siapa pun boleh mengusulkan. Pengelola meninjau dulu sebelum kata itu muncul di kuis.',
    word: 'Kata bahasa Bali (huruf Latin)', meaning: 'Arti', category: 'Kategori', difficulty: 'Tingkat', levels: { easy: 'Mudah', medium: 'Sedang', hard: 'Sulit' },
    name: 'Nama Anda (opsional)', preview: 'Aksara yang akan tampil', send: 'Kirim usulan', sending: 'Mengirim...',
    done: 'Terima kasih! Kata ini menunggu ditinjau. Silakan tambah lagi.',
  },
  en: {
    open: 'Add a quiz word', lede: 'Know a word that belongs in the quiz? Anyone can suggest one. A maintainer reviews it before it appears.',
    word: 'Balinese word (Latin letters)', meaning: 'Meaning', category: 'Category', difficulty: 'Level', levels: { easy: 'Easy', medium: 'Medium', hard: 'Hard' },
    name: 'Your name (optional)', preview: 'Script that will be shown', send: 'Send suggestion', sending: 'Sending...',
    done: 'Thank you! This word is waiting for review. Feel free to add another.',
  },
}

const field = { width: '100%', padding: '10px 12px', fontSize: 15, borderRadius: 0, border: '1px solid var(--line)', background: 'var(--ground)', color: 'var(--ink)', fontFamily: 'inherit' }
const EMPTY = { andap: '', indonesian: '', category: 'Umum', difficulty: 'easy', contributor: '', website: '' }

export default function QuizWordForm({ locale }) {
  const t = T[locale === 'en' ? 'en' : 'id']
  const { user } = useAuth()
  const [form, setForm] = useState(EMPTY)
  const [state, setState] = useState('idle')
  const [error, setError] = useState('')
  const box = useRef(null)

  // Links from the contribute page open the form straight away.
  useEffect(() => {
    if (window.location.hash !== '#tambah-kuis') return
    box.current.open = true
    box.current.scrollIntoView()
  }, [])

  const set = (key) => (e) => { setForm(f => ({ ...f, [key]: e.target.value })); if (state !== 'sending') setState('idle') }
  const submit = async (e) => {
    e.preventDefault()
    setState('sending')
    const res = await postJson('/api/dictionary-suggestions', { ...form, kind: 'quiz', andap: form.andap.trim().toLowerCase() }).catch(() => null)
    if (!res?.ok) { setError(await responseError(res, locale)); return setState('failed') }
    setForm(f => ({ ...EMPTY, category: f.category, difficulty: f.difficulty, contributor: f.contributor }))
    setState('done')
  }

  const label = { display: 'grid', gap: 4, fontSize: 13, fontWeight: 600 }
  return (
    <details ref={box} id="tambah-kuis" style={{ marginTop: 28, borderTop: '1px solid var(--line)', paddingTop: 16, scrollMarginTop: 80 }}>
      <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: 15 }}>{t.open}</summary>
      <p style={{ color: 'var(--mute)', fontSize: 14, lineHeight: 1.6, margin: '8px 0 14px' }}>{t.lede}</p>
      <form onSubmit={submit} style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', maxWidth: 640 }}>
        <label style={label}>{t.word}<input value={form.andap} onChange={set('andap')} required minLength={2} maxLength={60} autoCapitalize="none" style={field} /></label>
        <label style={label}>{t.meaning}<input value={form.indonesian} onChange={set('indonesian')} required maxLength={200} style={field} /></label>
        <label style={label}>{t.category}<select value={form.category} onChange={set('category')} style={field}>{QUIZ_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
        <label style={label}>{t.difficulty}<select value={form.difficulty} onChange={set('difficulty')} style={field}>{DIFFICULTIES.map(d => <option key={d} value={d}>{t.levels[d]}</option>)}</select></label>
        {!user && <label style={label}>{t.name}<input value={form.contributor} onChange={set('contributor')} maxLength={80} style={field} /></label>}
        {form.andap.trim() && (
          <div style={label}>{t.preview}<span lang="ban-Bali" style={{ fontFamily: 'var(--font-balinese)', fontSize: 28, fontWeight: 400, lineHeight: 1.9 }}>{convertLatinToBalinese(form.andap)}</span></div>
        )}
        {/* honeypot */}
        <input value={form.website} onChange={set('website')} tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1 }} />
        <div style={{ gridColumn: '1 / -1', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
          <button type="submit" disabled={state === 'sending'} style={{ padding: '10px 18px', fontSize: 14, fontWeight: 600, border: 0, borderRadius: 0, background: 'var(--accent)', color: '#fff', cursor: 'pointer' }}>{state === 'sending' ? t.sending : t.send}</button>
          <span role="status" style={{ fontSize: 14, color: state === 'failed' ? 'var(--danger)' : 'var(--ok)' }}>{state === 'failed' ? error : state === 'done' && t.done}</span>
        </div>
      </form>
    </details>
  )
}
