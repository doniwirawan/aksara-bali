import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { Confirm, Empty, Field, Filters, Head2, has, useLoad } from './shared'

const CATEGORIES = ['Tentang Aksara Bali', 'Cara Menggunakan Konverter', 'Fitur Latihan', 'Teknis & Kompatibilitas', 'Budaya & Sejarah', 'Umum']
const EMPTY = { category: 'Umum', question: '', answer: '', sort_order: 0, published: true }

function Editor({ item, send, onDone, onClose, setDirty }) {
  const [start] = useState(() => (item ? Object.fromEntries(Object.keys(EMPTY).map(k => [k, item[k]])) : EMPTY))
  const [form, setForm] = useState(start)
  const [saving, setSaving] = useState(false)
  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }))
  const dirty = JSON.stringify(form) !== JSON.stringify(start)
  useEffect(() => { setDirty(dirty); return () => setDirty(false) }, [dirty, setDirty])

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    const ok = await send('/api/faq-items', item ? 'PUT' : 'POST', { ...form, sort_order: parseInt(form.sort_order) || 0, ...(item && { id: item.id }) }, 'Pertanyaan tersimpan.')
    setSaving(false)
    if (ok) onDone()
  }
  return (
    <form onSubmit={save} className="adm-form">
      <Head2 title={item ? 'Edit pertanyaan' : 'Pertanyaan baru'} note={dirty ? 'Ada perubahan yang belum disimpan.' : undefined}>
        <button type="button" className="dash-button is-quiet" onClick={onClose}>Tutup</button>
        <button type="submit" className="dash-button" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
      </Head2>
      <section className="dash-card">
        <Field label="Pertanyaan, wajib"><input className="adm-input" value={form.question} required onChange={set('question')} /></Field>
        <Field label="Jawaban, wajib"><textarea className="adm-input" rows={8} value={form.answer} required onChange={set('answer')} /></Field>
        <div className="adm-row">
          <Field label="Kategori"><select className="adm-input" value={form.category} onChange={set('category')}>{[...new Set([...CATEGORIES, form.category])].map(c => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Urutan" hint="Angka kecil tampil lebih dulu."><input type="number" className="adm-input" value={form.sort_order} onChange={set('sort_order')} /></Field>
        </div>
        <label className="adm-check"><input type="checkbox" checked={!!form.published} onChange={e => setForm(f => ({ ...f, published: e.target.checked }))} /> Tampilkan di halaman FAQ</label>
      </section>
    </form>
  )
}

export default function Faq({ report, send, setDirty, guard }) {
  const { data, busy, reload } = useLoad('/api/faq-items', report)
  const [editing, setEditing] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const open = (item) => { setEditing(item); window.scrollTo(0, 0) }

  if (editing) {
    return <Editor item={editing === 'new' ? null : editing} send={send} setDirty={setDirty}
      onClose={() => guard(() => setEditing(null))} onDone={() => { setEditing(null); reload() }} />
  }

  const items = data || []
  const live = items.filter(i => i.published).length
  const shown = items.filter(i => (status === 'all' || !!i.published === (status === 'live')) && has(`${i.question} ${i.answer}`, search))
  const groups = [...new Set(shown.map(i => i.category))]
  const toggle = async (i) => { if (await send('/api/faq-items', 'PUT', { id: i.id, published: !i.published }, i.published ? 'Pertanyaan disembunyikan.' : 'Pertanyaan ditampilkan.')) reload() }

  return (
    <>
      <Head2 title="FAQ" busy={busy} onReload={reload}><button type="button" className="dash-button" onClick={() => open('new')}><Plus size={16} /> Pertanyaan baru</button></Head2>
      <Filters search={search} onSearch={setSearch} placeholder="Cari pertanyaan atau jawaban" value={status} onChange={setStatus}
        options={[['all', 'Semua', items.length], ['live', 'Tampil', live], ['hidden', 'Tersembunyi', items.length - live]]} />
      {!data ? busy && <Empty>Memuat...</Empty> : shown.length === 0 && <Empty>{items.length ? 'Tidak ada pertanyaan yang cocok.' : 'Belum ada pertanyaan di database. Pertanyaan bawaan di halaman FAQ tetap tampil.'}</Empty>}
      {groups.map(group => (
        <section key={group}>
          <h2 className="adm-group">{group}</h2>
          <ul className="adm-list">
            {shown.filter(i => i.category === group).map(i => (
              <li key={i.id}>
                <div className="adm-list__main">
                  <h3>{i.question}</h3>
                  <p className="adm-clamp">{i.answer}</p>
                  <p>{!i.published && <span className="adm-tag is-warn">Tersembunyi</span>} urutan {i.sort_order}</p>
                </div>
                <div className="adm-actions">
                  <button type="button" className="dash-button" onClick={() => open(i)}>Edit</button>
                  <button type="button" className="dash-button is-quiet" onClick={() => toggle(i)}>{i.published ? 'Sembunyikan' : 'Tampilkan'}</button>
                  <button type="button" className="dash-button is-quiet adm-remove" onClick={() => setRemoving(i)}>Hapus</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {removing && <Confirm title="Hapus pertanyaan?" text={`"${removing.question}" dihapus permanen dan tidak bisa dikembalikan.`} action="Hapus pertanyaan" onClose={() => setRemoving(null)}
        onConfirm={async () => { if (await send('/api/faq-items', 'DELETE', { id: removing.id }, 'Pertanyaan dihapus.')) reload() }} />}
    </>
  )
}
