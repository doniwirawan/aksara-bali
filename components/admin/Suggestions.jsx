import { useState } from 'react'
import { Forms, seen } from '../ReviewQueue'
import { isReport } from '../../utils/suggestion'
import SuggestionForm from '../SuggestionForm'
import { Dialog, Empty, Filters, Head2, day, has, useLoad } from './shared'

const KIND = { add: 'Kata baru', edit: 'Suntingan', flag: 'Laporan', quiz: 'Kata kuis', script: 'Laporan konverter' }
const STATUS = { accepted: ['Diterima', 'is-ok'], rejected: ['Ditolak', 'is-bad'], pending: ['Menunggu', 'is-warn'] }

export default function Suggestions({ report, send }) {
  const { data, busy, reload } = useLoad('/api/dictionary-suggestions', report)
  const [status, setStatus] = useState('pending')
  const [search, setSearch] = useState('')
  const [deciding, setDeciding] = useState(null)
  const [fixing, setFixing] = useState(null)

  const items = data || []
  const count = (s) => items.filter(i => i.status === s).length
  const shown = items.filter(i => i.status === status && has([i.indonesian, i.andap, i.singgih, i.sor, i.mider, i.contributor].filter(Boolean).join(' '), search))
  const decide = async (item, next, words) => {
    setDeciding(item.id)
    const done = { accepted: 'Usulan diterima.', rejected: 'Usulan ditolak.', pending: 'Keputusan dibatalkan. Usulan kembali menunggu.' }[next]
    if (await send('/api/dictionary-suggestions', 'PUT', { id: item.id, status: next, ...words }, done)) { setFixing(null); await reload() }
    setDeciding(null)
  }

  return (
    <>
      <Head2 title="Usulan kamus" busy={busy} onReload={reload}
        note={<>Kata, suntingan, dan kata kuis yang diterima langsung tampil di <a href="/translate/">kamus</a> atau <a href="/practice/">latihan</a>. Laporan konverter hanya terlihat di sini dan oleh pengelola; menerimanya tidak mengubah konverter. Pengelola meninjau antrean yang sama di <a href="/contribute/">halaman kontribusi</a>.</>} />
      <Filters search={search} onSearch={setSearch} placeholder="Cari kata atau pengusul" value={status} onChange={setStatus}
        options={[['pending', 'Menunggu', count('pending')], ['accepted', 'Diterima', count('accepted')], ['rejected', 'Ditolak', count('rejected')]]} />
      {!data ? busy && <Empty>Memuat...</Empty> : shown.length === 0 ? <Empty>{search ? 'Tidak ada usulan yang cocok.' : status === 'pending' ? 'Semua usulan sudah ditinjau.' : 'Belum ada usulan di sini.'}</Empty> : (
        <ul className="adm-list">
          {shown.map(i => (
            <li key={i.id}>
              <div className="adm-list__main">
                <h2>{i.indonesian}</h2>
                <p><span className={`adm-tag ${STATUS[i.status][1]}`}>{STATUS[i.status][0]}</span> {KIND[i.kind]}{i.category && ` (${i.category}, ${i.difficulty})`} · {i.contributor || 'anonim'} · {day(i.created_at)}{i.reviewer && ` · ditinjau ${i.reviewer}`}</p>
                <div className="adm-forms"><Forms item={i} /></div>
                {i.kind === 'edit' && i.target && <p>Semula: {JSON.parse(i.target).filter(Boolean).join(' / ')}</p>}
                {i.kind === 'flag' && i.reported_entry && <p>Entri yang dilaporkan: {i.reported_entry}</p>}
                {i.note && <p className="adm-quote">{i.note}</p>}
              </div>
              <div className="adm-actions">
                {i.status === 'pending' ? <>
                  <button type="button" className="dash-button" disabled={deciding === i.id} onClick={() => decide(i, 'accepted', seen(i))}>Terima</button>
                  {!isReport(i.kind) && <button type="button" className="dash-button is-quiet" disabled={deciding === i.id} onClick={() => setFixing(i)}>Perbaiki</button>}
                  <button type="button" className="dash-button is-quiet" disabled={deciding === i.id} onClick={() => decide(i, 'rejected')}>Tolak</button>
                </> : <button type="button" className="dash-button is-quiet" disabled={deciding === i.id} onClick={() => decide(i, 'pending')}>Batalkan keputusan</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {fixing && (
        <Dialog title="Perbaiki usulan" onClose={() => setFixing(null)} wide>
          <SuggestionForm item={fixing} locale="id" action="Simpan dan terima" onSave={(words) => decide(fixing, 'accepted', words)} onCancel={() => setFixing(null)} />
        </Dialog>
      )}
    </>
  )
}
