import { useEffect, useState } from 'react'
import { BookOpen } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { apiFetch } from '../utils/api'
import { responseError } from '../utils/errors'
import { contributorPath } from '../utils/contributorPath'
import SuggestionForm from './SuggestionForm'

const T = {
  id: {
    title: 'Kontribusi', name: 'Nama tampilan', page: 'Buka halaman publik Anda', nameHint: 'Menjadi nama halaman publik Anda. Kosongkan untuk tetap anonim. Email Anda tidak pernah ditampilkan.',
    save: 'Simpan', saved: 'Tersimpan.',
    supporter: 'Anda terdaftar sebagai pendukung.', maintainer: 'Anda pengelola: Anda bisa meninjau usulan.', review: 'Tinjau usulan',
    applied: 'Lamaran Anda sebagai pengelola sedang menunggu persetujuan admin.',
    apply: 'Lamar jadi pengelola', reason: 'Pengalaman Anda dengan bahasa atau aksara Bali', send: 'Kirim lamaran',
    edit: 'Ubah', withdraw: 'Tarik', sure: 'Ya, tarik', keep: 'Batal', withdrawn: 'Usulan ditarik.',
    mine: 'Usulan Anda', none: 'Belum ada usulan.', start: 'Usulkan kata pertama Anda di kamus',
    status: { pending: 'menunggu', accepted: 'diterima', rejected: 'ditolak' },
  },
  en: {
    title: 'Contributions', name: 'Public name', page: 'Open your public page', nameHint: 'The name of your public page. Leave empty to stay anonymous. Your email is never shown.',
    save: 'Save', saved: 'Saved.',
    supporter: 'You are registered as a supporter.', maintainer: 'You are a maintainer: you can review suggestions.', review: 'Review suggestions',
    applied: 'Your maintainer application is waiting for the admin.',
    apply: 'Apply as maintainer', reason: 'Your experience with Balinese language or script', send: 'Send application',
    edit: 'Edit', withdraw: 'Withdraw', sure: 'Yes, withdraw', keep: 'Cancel', withdrawn: 'Suggestion withdrawn.',
    mine: 'Your suggestions', none: 'No suggestions yet.', start: 'Suggest your first word in the dictionary',
    status: { pending: 'pending', accepted: 'accepted', rejected: 'rejected' },
  },
}

const field = { width: '100%', padding: '10px 12px', fontSize: 15, borderRadius: 0, border: '1px solid var(--line)', background: 'var(--ground)', color: 'var(--ink)', fontFamily: 'inherit' }
const button = { padding: '10px 16px', fontSize: 14, fontWeight: 600, borderRadius: 0, border: 0, background: 'var(--accent)', color: '#fff', cursor: 'pointer' }

export default function ContributorCard({ locale, onPage }) {
  const { user, setUser, isReviewer } = useAuth()
  const t = T[locale === 'en' ? 'en' : 'id']
  const [name, setName] = useState(user.displayName || '')
  const [reason, setReason] = useState('')
  const [applying, setApplying] = useState(false)
  const [message, setMessage] = useState(null)
  const [items, setItems] = useState([])
  const [open, setOpen] = useState(null) // { id, mode: 'edit' | 'withdraw' }
  const [result, setResult] = useState(null)

  const load = () => apiFetch('/api/contributor').then(r => (r.ok ? r.json() : [])).then(setItems).catch(() => {})
  useEffect(() => { load() }, [])

  const change = async (method, body, done) => {
    const res = await apiFetch('/api/contributor', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null)
    if (!res?.ok) return setResult({ error: true, text: await responseError(res, locale) })
    setOpen(null)
    setResult({ text: done })
    await load()
  }

  const save = async (e) => {
    e.preventDefault()
    const res = await apiFetch('/api/contributor', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: name, maintainer: applying, reason }),
    }).catch(() => null)
    if (!res?.ok) return setMessage({ error: true, text: await responseError(res, locale) })
    setUser((await res.json()).user)
    setApplying(false)
    setMessage({ text: t.saved })
  }

  const muted = { color: 'var(--mute)', fontSize: 14, lineHeight: 1.6, margin: 0 }
  return (
    <section id="kontribusi" style={{ background: 'var(--surface)', border: '1px solid var(--line)', padding: 24, marginBottom: 28, scrollMarginTop: 80 }}>
      <h2 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 10px', display: 'flex', alignItems: 'center', gap: 8 }}><BookOpen size={18} /> {t.title}</h2>
      <p style={muted}>
        {isReviewer ? t.maintainer : user.maintainerApplied ? t.applied : t.supporter}
        {isReviewer && <> <a href="/contribute/#tinjau" style={{ color: 'var(--accent)' }}>{t.review}</a></>}
        {user.displayName && !onPage && <> <a href={contributorPath(user.displayName)} style={{ color: 'var(--accent)' }}>{t.page}</a></>}
      </p>

      <form onSubmit={save} style={{ display: 'grid', gap: 10, margin: '16px 0 20px', maxWidth: 460 }}>
        <label style={{ display: 'grid', gap: 4, fontSize: 13, fontWeight: 600 }}>
          {t.name}
          <input value={name} onChange={e => setName(e.target.value)} minLength={2} maxLength={40} required={applying} style={field} />
        </label>
        <p style={{ ...muted, fontSize: 12.5 }}>{t.nameHint}</p>
        {applying && (
          <label style={{ display: 'grid', gap: 4, fontSize: 13, fontWeight: 600 }}>
            {t.reason}
            <textarea value={reason} onChange={e => setReason(e.target.value)} required maxLength={500} rows={3} style={{ ...field, resize: 'vertical' }} />
          </label>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <button type="submit" style={button}>{applying ? t.send : t.save}</button>
          {!isReviewer && !user.maintainerApplied && !applying && (
            <button type="button" onClick={() => setApplying(true)} style={{ ...button, background: 'transparent', color: 'var(--ink)', border: '1px solid var(--line-strong)' }}>{t.apply}</button>
          )}
          <span role="status" style={{ fontSize: 13, color: message?.error ? 'var(--danger)' : 'var(--ok)' }}>{message?.text}</span>
        </div>
      </form>

      <h3 style={{ fontSize: 14, fontWeight: 700, margin: '0 0 8px' }}>{t.mine}</h3>
      <p role="status" style={{ ...muted, color: result?.error ? 'var(--danger)' : 'var(--ok)' }}>{result?.text}</p>
      {items.length === 0
        ? <p style={muted}>{t.none} <a href="/translate/" style={{ color: 'var(--accent)' }}>{t.start}</a></p>
        : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {items.map(i => (
              <li key={i.id} style={{ padding: '8px 0', borderTop: '1px solid var(--line)', fontSize: 14 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '6px 12px' }}>
                  <span style={{ overflowWrap: 'anywhere', flex: '1 1 160px' }}>{i.indonesian} <span style={{ color: i.status === 'accepted' ? 'var(--ok)' : 'var(--mute)' }}>· {t.status[i.status]}</span></span>
                  {i.status === 'pending' && open?.id !== i.id && <span style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="dash-button is-quiet" onClick={() => setOpen({ id: i.id, mode: 'edit' })}>{t.edit}</button>
                    <button type="button" className="dash-button is-quiet" onClick={() => setOpen({ id: i.id, mode: 'withdraw' })}>{t.withdraw}</button>
                  </span>}
                  {open?.id === i.id && open.mode === 'withdraw' && <span style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="dash-button" onClick={() => change('DELETE', { id: i.id }, t.withdrawn)}>{t.sure}</button>
                    <button type="button" className="dash-button is-quiet" onClick={() => setOpen(null)}>{t.keep}</button>
                  </span>}
                </div>
                {open?.id === i.id && open.mode === 'edit' && <SuggestionForm item={i} locale={locale} action={t.save} withNote onSave={(words) => change('PATCH', { id: i.id, ...words }, t.saved)} onCancel={() => setOpen(null)} />}
              </li>
            ))}
          </ul>
        )}
    </section>
  )
}
