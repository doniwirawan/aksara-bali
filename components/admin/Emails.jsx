import { useState } from 'react'
import { ClipboardList, Download } from 'lucide-react'
import { errorText } from '../../utils/errors'
import { Empty, Filters, Head2, has, time, useLoad } from './shared'

const SOURCE = {
  'play-test': 'Uji coba Google Play', 'apk-download-page': 'Halaman unduh', 'apk-download-page-legacy': 'Halaman unduh (ponsel lama)',
  'apk-footer': 'Tautan footer', 'apk-landing': 'Beranda', 'converter-text-result': 'Hasil konverter',
}
const LANGUAGE = { id: 'Indonesia', en: 'Inggris' }

// One row per address: the newest submission, plus every place it was left.
function byAddress(leads) {
  const seen = new Map()
  for (const l of leads) {
    if (!seen.has(l.email)) seen.set(l.email, { ...l, sources: new Set() })
    if (l.source) seen.get(l.email).sources.add(l.source)
  }
  return [...seen.values()]
}
// Quoted, and never a formula when a spreadsheet opens the file.
const cell = (v) => `"${String(v ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`

export default function Emails({ report }) {
  const { data, busy, reload } = useLoad('/api/email-leads', report)
  const [search, setSearch] = useState('')
  const [source, setSource] = useState('all')
  const [copied, setCopied] = useState(false)

  const people = byAddress(data || [])
  const label = (s) => SOURCE[s] || s
  const sources = [...new Set(people.flatMap(p => [...p.sources]))]
  const shown = people.filter(p => (source === 'all' || p.sources.has(source)) && has(p.email, search))

  // Play Console takes tester addresses as a comma-separated list.
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shown.map(p => p.email).join(', '))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { report(errorText('copy')) }
  }
  const save = () => {
    const rows = [['email', 'source', 'locale', 'created_at'], ...shown.map(p => [p.email, [...p.sources].join(' '), p.locale, p.created_at])]
    const url = URL.createObjectURL(new Blob([rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }))
    Object.assign(document.createElement('a'), { href: url, download: `email-aksarabali-${new Date().toISOString().slice(0, 10)}.csv` }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <>
      <Head2 title="Email terkumpul" busy={busy} onReload={reload} note="Salin menghasilkan daftar berpisah koma, siap ditempel di daftar penguji Play Console. Salin dan CSV mengikuti saringan di bawah.">
        <button type="button" className="dash-button" onClick={copy} disabled={shown.length === 0}><ClipboardList size={16} /> <span aria-live="polite">{copied ? 'Tersalin' : `Salin ${shown.length} email`}</span></button>
        <button type="button" className="dash-button is-quiet" onClick={save} disabled={shown.length === 0}><Download size={16} /> CSV</button>
      </Head2>
      <Filters search={search} onSearch={setSearch} placeholder="Cari email" value={source} onChange={setSource}
        options={[['all', 'Semua', people.length], ...sources.map(s => [s, label(s), people.filter(p => p.sources.has(s)).length])]} />
      {!data ? busy && <Empty>Memuat...</Empty> : shown.length === 0 ? <Empty>{people.length ? 'Tidak ada email yang cocok.' : 'Belum ada email masuk.'}</Empty> : (
        <div className="dash-card adm-scroll">
          <table className="adm-table">
            <thead><tr><th>Email</th><th>Dari</th><th>Bahasa</th><th>Terakhir mengisi</th></tr></thead>
            <tbody>{shown.map(p => <tr key={p.id}><td><strong>{p.email}</strong></td><td>{[...p.sources].map(label).join(', ') || '–'}</td><td>{LANGUAGE[p.locale] || p.locale || '–'}</td><td>{time(p.created_at)}</td></tr>)}</tbody>
          </table>
        </div>
      )}
    </>
  )
}
