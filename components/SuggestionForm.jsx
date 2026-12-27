import { useState } from 'react'
import { DIFFICULTIES, QUIZ_CATEGORIES } from '../utils/quizCategories'

const T = {
  id: { indonesian: 'Bahasa Indonesia', andap: 'Andap', singgih: 'Alus singgih', sor: 'Alus sor', mider: 'Mider', word: 'Kata Bali', meaning: 'Arti', note: 'Catatan', right: 'Seharusnya', category: 'Kategori', difficulty: 'Tingkat', cancel: 'Batal', busy: 'Menyimpan...', level: { easy: 'Mudah', medium: 'Sedang', hard: 'Sulit' } },
  en: { indonesian: 'Indonesian', andap: 'Andap', singgih: 'Alus singgih', sor: 'Alus sor', mider: 'Mider', word: 'Balinese word', meaning: 'Meaning', note: 'Note', right: 'Should be', category: 'Category', difficulty: 'Level', cancel: 'Cancel', busy: 'Saving...', level: { easy: 'Easy', medium: 'Medium', hard: 'Hard' } },
}

// Edits the text of one suggestion: its contributor's own, or a reviewer's correction.
export default function SuggestionForm({ item, locale, action, withNote, onSave, onCancel }) {
  const t = T[locale === 'en' ? 'en' : 'id']
  const quiz = item.kind === 'quiz'
  const names = item.kind === 'flag' ? [] : item.kind === 'script' ? ['andap'] : quiz ? ['andap', 'indonesian'] : ['indonesian', 'andap', 'singgih', 'sor', 'mider']
  if (withNote) names.push('note')
  const [form, setForm] = useState(() => Object.fromEntries([...names, ...(quiz ? ['category', 'difficulty'] : [])].map(n => [n, item[n] || ''])))
  const [busy, setBusy] = useState(false)
  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value })
  const label = (n) => (item.kind === 'script' && n === 'andap' ? t.right : quiz && n === 'andap' ? t.word : quiz && n === 'indonesian' ? t.meaning : t[n])

  return (
    <form className="dash-form" onSubmit={async (e) => { e.preventDefault(); setBusy(true); await onSave(form); setBusy(false) }}>
      {names.map(n => <label key={n}>{label(n)}<input value={form[n]} onChange={set(n)} required={n === 'indonesian' || (quiz && n === 'andap')} maxLength={n === 'note' ? 500 : 200} /></label>)}
      {quiz && <>
        <label>{t.category}<select value={form.category} onChange={set('category')}>{QUIZ_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
        <label>{t.difficulty}<select value={form.difficulty} onChange={set('difficulty')}>{DIFFICULTIES.map(d => <option key={d} value={d}>{t.level[d]}</option>)}</select></label>
      </>}
      <button type="submit" className="dash-button" disabled={busy}>{busy ? t.busy : action}</button>
      <button type="button" className="dash-button is-quiet" onClick={onCancel} disabled={busy}>{t.cancel}</button>
    </form>
  )
}
