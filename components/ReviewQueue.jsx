import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '../utils/api'
import { responseError } from '../utils/errors'
import { isReport } from '../utils/suggestion'
import SuggestionForm from './SuggestionForm'
import { convertLatinToBalinese } from '../utils/balineseConverter'

const T = {
  id: {
    title: 'Menunggu ditinjau', empty: 'Tidak ada usulan yang menunggu.', accept: 'Terima', reject: 'Tolak', fix: 'Perbaiki', fixed: 'Simpan dan terima', undo: 'Urungkan',
    before: 'Semula', own: 'Usulan Anda sendiri; pengelola lain yang meninjau.', by: 'oleh', anon: 'anonim',
    kind: { add: 'Kata baru', edit: 'Suntingan', flag: 'Laporan', quiz: 'Kata kuis', script: 'Laporan konverter' }, status: { accepted: 'Diterima', rejected: 'Ditolak' }, done: 'Keputusan terakhir',
  },
  en: {
    title: 'Waiting for review', empty: 'Nothing is waiting for review.', accept: 'Accept', reject: 'Reject', fix: 'Correct', fixed: 'Save and accept', undo: 'Undo',
    before: 'Before', own: 'Your own suggestion; another maintainer reviews it.', by: 'by', anon: 'anonymous',
    kind: { add: 'New word', edit: 'Edit', flag: 'Report', quiz: 'Quiz word', script: 'Converter report' }, status: { accepted: 'Accepted', rejected: 'Rejected' }, done: 'Latest decisions',
  },
}

const button = { padding: '8px 14px', fontSize: 14, fontWeight: 600, borderRadius: 0, cursor: 'pointer', border: '1px solid var(--line-strong)', background: 'transparent', color: 'var(--ink)' }

export function Forms({ item, locale }) {
  if (item.kind === 'script') return [[locale === 'en' ? 'Converter wrote' : 'Hasil konverter', item.reported_entry], [locale === 'en' ? 'Should be' : 'Seharusnya', item.andap]]
    .filter(([, v]) => v)
    .map(([label, v]) => <span key={label} style={{ marginRight: 14 }}><span style={{ color: 'var(--mute)' }}>{label}:</span> <strong style={{ fontFamily: 'var(--font-balinese), var(--font-sans)', fontWeight: 400, fontSize: 18, lineHeight: 1.9 }}>{v}</strong></span>)
  if (item.kind === 'quiz') return <strong>{item.andap} <span lang="ban-Bali" style={{ fontFamily: 'var(--font-balinese)', fontWeight: 400, fontSize: 22, lineHeight: 1.9 }}>{convertLatinToBalinese(item.andap)}</span></strong>
  return [['Andap', item.andap], ['Alus singgih', item.singgih], ['Alus sor', item.sor], ['Mider', item.mider]]
    .filter(([, v]) => v)
    .map(([label, v]) => <span key={label} style={{ marginRight: 14 }}><span style={{ color: 'var(--mute)' }}>{label}:</span> <strong>{v}</strong></span>)
}

// Sent along when accepting, so what goes public is the text the reviewer saw, even
// if its contributor changed it in the meantime.
export const seen = ({ kind, indonesian, andap, singgih, sor, mider }) => (isReport(kind) ? {} : { indonesian, andap, singgih, sor, mider })

export default function ReviewQueue({ locale, isAdmin, onChange }) {
  const t = T[locale === 'en' ? 'en' : 'id']
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [fixing, setFixing] = useState(null)

  const load = useCallback(async () => {
    const res = await apiFetch('/api/dictionary-suggestions').catch(() => null)
    if (res?.ok) setItems(await res.json())
    else setError(await responseError(res, locale))
  }, [locale])
  useEffect(() => { load() }, [load])

  const decide = async (id, status, words) => {
    setError('')
    const res = await apiFetch('/api/dictionary-suggestions', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status, ...words }),
    }).catch(() => null)
    if (!res?.ok) return setError(await responseError(res, locale))
    setFixing(null)
    await load()
    onChange()
  }

  if (!items) return error ? <p role="alert" style={{ color: 'var(--danger)', fontSize: 14 }}>{error}</p> : null
  const pending = items.filter(i => i.status === 'pending')
  const decided = items.filter(i => i.reviewed_at).sort((a, b) => b.reviewed_at.localeCompare(a.reviewed_at)).slice(0, 10)

  const row = (item) => (
    <li key={item.id} style={{ padding: '14px 0', borderTop: '1px solid var(--line)', fontSize: 14, lineHeight: 1.6, overflowWrap: 'anywhere' }}>
      <div>
        <span style={{ color: 'var(--mute)' }}>{t.kind[item.kind]}{item.status !== 'pending' && ` · ${t.status[item.status]}`}</span>{' '}
        <strong style={{ fontSize: 16 }}>{item.indonesian}</strong>{' '}
        <span style={{ color: 'var(--mute)' }}>{t.by} {item.contributor || t.anon}, {item.created_at.slice(0, 10)}</span>
      </div>
      <div><Forms item={item} locale={locale} />{item.category && <span style={{ color: 'var(--mute)' }}> · {item.category}, {item.difficulty}</span>}</div>
      {item.kind === 'edit' && item.target && <div style={{ color: 'var(--mute)' }}>{t.before}: {JSON.parse(item.target).filter(Boolean).join(' / ')}</div>}
      {item.kind === 'flag' && item.reported_entry && <div style={{ color: 'var(--mute)' }}>{t.before}: {item.reported_entry}</div>}
      {item.note && <div style={{ fontStyle: 'italic' }}>{item.note}</div>}
      {item.mine && !isAdmin ? <div style={{ color: 'var(--mute)' }}>{t.own}</div> : fixing === item.id ? (
        <SuggestionForm item={item} locale={locale} action={t.fixed} onSave={(words) => decide(item.id, 'accepted', words)} onCancel={() => setFixing(null)} />
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
          {item.status === 'pending' ? <>
            <button onClick={() => decide(item.id, 'accepted', seen(item))} style={{ ...button, background: 'var(--ok)', borderColor: 'var(--ok)', color: '#fff' }}>{t.accept}</button>
            {!isReport(item.kind) && <button onClick={() => setFixing(item.id)} style={button}>{t.fix}</button>}
            <button onClick={() => decide(item.id, 'rejected')} style={button}>{t.reject}</button>
          </> : <button onClick={() => decide(item.id, 'pending')} style={button}>{t.undo}</button>}
        </div>
      )}
    </li>
  )
  const list = { listStyle: 'none', padding: 0, margin: 0 }

  return (
    <section id="tinjau" style={{ background: 'var(--surface)', border: '2px solid var(--line-strong)', padding: 24, marginTop: 32, scrollMarginTop: 80 }}>
      <h2 style={{ fontSize: 20, fontWeight: 800, margin: '0 0 12px' }}>{t.title} ({pending.length})</h2>
      {error && <p role="alert" style={{ color: 'var(--danger)', fontSize: 14 }}>{error}</p>}
      {pending.length ? <ul style={list}>{pending.map(row)}</ul> : <p style={{ color: 'var(--mute)', margin: 0 }}>{t.empty}</p>}
      {decided.length > 0 && (
        <details style={{ marginTop: 20 }}>
          <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: 14, paddingBottom: 8 }}>{t.done}</summary>
          <ul style={list}>{decided.map(row)}</ul>
        </details>
      )}
    </section>
  )
}
