import { useEffect, useState } from 'react'
import { BookOpen } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { apiFetch } from '../utils/api'

const T = {
  id: {
    title: 'Kontribusi', name: 'Nama tampilan', nameHint: 'Tampil di halaman kontributor. Kosongkan untuk tetap anonim. Email Anda tidak pernah ditampilkan.',
    save: 'Simpan', saved: 'Tersimpan.', failed: 'Gagal menyimpan. Coba lagi.',
    supporter: 'Anda terdaftar sebagai pendukung.', maintainer: 'Anda pengelola: Anda bisa meninjau usulan.', review: 'Tinjau usulan',
    applied: 'Lamaran Anda sebagai pengelola sedang menunggu persetujuan admin.',
    apply: 'Lamar jadi pengelola', reason: 'Pengalaman Anda dengan bahasa atau aksara Bali', send: 'Kirim lamaran',
    mine: 'Usulan Anda', none: 'Belum ada usulan.', start: 'Usulkan kata pertama Anda di kamus',
    status: { pending: 'menunggu', accepted: 'diterima', rejected: 'ditolak' },
  },
  en: {
    title: 'Contributions', name: 'Public name', nameHint: 'Shown on the contributors page. Leave empty to stay anonymous. Your email is never shown.',
    save: 'Save', saved: 'Saved.', failed: 'Could not save. Please try again.',
    supporter: 'You are registered as a supporter.', maintainer: 'You are a maintainer: you can review suggestions.', review: 'Review suggestions',
    applied: 'Your maintainer application is waiting for the admin.',
    apply: 'Apply as maintainer', reason: 'Your experience with Balinese language or script', send: 'Send application',
    mine: 'Your suggestions', none: 'No suggestions yet.', start: 'Suggest your first word in the dictionary',
    status: { pending: 'pending', accepted: 'accepted', rejected: 'rejected' },
  },
}

const field = { width: '100%', padding: '10px 12px', fontSize: 15, borderRadius: 0, border: '1px solid var(--line)', background: 'var(--ground)', color: 'var(--ink)', fontFamily: 'inherit' }
const button = { padding: '10px 16px', fontSize: 14, fontWeight: 600, borderRadius: 0, border: 0, background: 'var(--accent)', color: '#fff', cursor: 'pointer' }

export default function ContributorCard({ locale }) {
  const { user, setUser, isReviewer } = useAuth()
  const t = T[locale === 'en' ? 'en' : 'id']
  const [name, setName] = useState(user.displayName || '')
  const [reason, setReason] = useState('')
  const [applying, setApplying] = useState(false)
  const [message, setMessage] = useState(null)
  const [items, setItems] = useState([])

  useEffect(() => {
    apiFetch('/api/contributor').then(r => (r.ok ? r.json() : [])).then(setItems).catch(() => {})
  }, [])

  const save = async (e) => {
    e.preventDefault()
    try {
      const res = await apiFetch('/api/contributor', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName: name, maintainer: applying, reason }),
      })
      const data = await res.json()
      if (!res.ok) return setMessage({ error: true, text: data.error })
      setUser(data.user)
      setApplying(false)
      setMessage({ text: t.saved })
    } catch {
      setMessage({ error: true, text: t.failed })
    }
  }

  const muted = { color: 'var(--mute)', fontSize: 14, lineHeight: 1.6, margin: 0 }
  return (
    <section id="kontribusi" style={{ background: 'var(--surface)', border: '1px solid var(--line)', padding: 24, marginBottom: 28, scrollMarginTop: 80 }}>
      <h2 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 10px', display: 'flex', alignItems: 'center', gap: 8 }}><BookOpen size={18} /> {t.title}</h2>
      <p style={muted}>
        {isReviewer ? t.maintainer : user.maintainerApplied ? t.applied : t.supporter}
        {isReviewer && <> <a href="/contribute/#tinjau" style={{ color: 'var(--accent)' }}>{t.review}</a></>}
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
      {items.length === 0
        ? <p style={muted}>{t.none} <a href="/translate/" style={{ color: 'var(--accent)' }}>{t.start}</a></p>
        : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {items.map(i => (
              <li key={i.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '8px 0', borderTop: '1px solid var(--line)', fontSize: 14 }}>
                <span style={{ overflowWrap: 'anywhere' }}>{i.indonesian}</span>
                <span style={{ color: i.status === 'accepted' ? 'var(--ok)' : 'var(--mute)' }}>{t.status[i.status]}</span>
              </li>
            ))}
          </ul>
        )}
    </section>
  )
}
