import { useState } from 'react'
import { Flag } from 'lucide-react'
import { apiFetch } from '../utils/api'
import { responseError } from '../utils/errors'

const MAX = 120 // one report is about a word or a phrase, not a whole text
const T = {
  id: {
    open: 'Hasilnya salah? Laporkan', part: 'Kata atau bagian yang salah', result: 'Hasil sekarang', right: 'Seharusnya (kalau tahu)', note: 'Keterangan atau sumber (opsional)',
    send: 'Kirim laporan', sending: 'Mengirim...', cancel: 'Batal', thanks: 'Terima kasih! Pengelola akan memeriksanya.', who: 'Laporan ini hanya dibaca pengelola.',
  },
  en: {
    open: 'Wrong result? Report it', part: 'The word or part that is wrong', result: 'Current result', right: 'What it should be (if you know)', note: 'Explanation or source (optional)',
    send: 'Send report', sending: 'Sending...', cancel: 'Cancel', thanks: 'Thank you! A maintainer will check it.', who: 'Only maintainers read this report.',
  },
}

// A small "this is wrong" button for converted text. `convert` turns the reported part
// into the result shown, so the report holds exactly what the converter wrote for it.
export default function ReportScript({ text, convert, locale }) {
  const t = T[locale === 'en' ? 'en' : 'id']
  const [form, setForm] = useState(null)
  const [state, setState] = useState('') // '' | 'sending' | 'done'
  const [error, setError] = useState('')
  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value })

  const send = async (e) => {
    e.preventDefault()
    setState('sending')
    setError('')
    const res = await apiFetch('/api/dictionary-suggestions', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'script', indonesian: form.part, reportedEntry: convert(form.part.trim()), andap: form.right, note: form.note }),
    }).catch(() => null)
    if (res?.ok) { setForm(null); return setState('done') }
    setError(await responseError(res, locale))
    setState('')
  }

  if (!form) return (
    <div className="report">
      <button type="button" className="report__open" data-track="report-script" onClick={() => { setState(''); setForm({ part: text.trim().length > MAX ? '' : text.trim(), right: '', note: '' }) }}>
        <Flag size={13} /> {t.open}
      </button>
      <span role="status" style={{ color: 'var(--ok)' }}>{state === 'done' && t.thanks}</span>
    </div>
  )
  return (
    <form className="report dash-form" onSubmit={send}>
      <label>{t.part}<input value={form.part} onChange={set('part')} required maxLength={MAX} /></label>
      {form.part.trim() && <p className="report__result">{t.result}: <strong>{convert(form.part.trim())}</strong></p>}
      <label>{t.right}<input value={form.right} onChange={set('right')} maxLength={200} /></label>
      <label>{t.note}<input value={form.note} onChange={set('note')} maxLength={500} /></label>
      <p className="dash-note">{t.who}</p>
      {error && <p role="alert" style={{ color: 'var(--danger)', margin: 0 }}>{error}</p>}
      <div className="report__buttons">
        <button type="submit" className="dash-button" disabled={state === 'sending'}>{state === 'sending' ? t.sending : t.send}</button>
        <button type="button" className="dash-button is-quiet" onClick={() => { setForm(null); setError('') }}>{t.cancel}</button>
      </div>
    </form>
  )
}
