import { useEffect, useState } from 'react'
import { Image as ImageIcon, Plus } from 'lucide-react'
import { inline, renderMarkdown, splitFootnotes } from '../../utils/articleMarkdown'
import PhotoPicker from './PhotoPicker'
import { Confirm, Empty, Field, Filters, Head2, has, time, useLoad } from './shared'

const CATEGORIES = ['Sejarah & Budaya', 'Panduan Belajar', 'Linguistik', 'Naskah Kuno', 'Teknologi & Budaya', 'Umum']
const EMPTY = { slug: '', title: '', title_en: '', excerpt: '', excerpt_en: '', content: '', content_en: '', category: 'Umum', tags: '', image_url: '', image_credit: '', image_credit_url: '', image_source_url: '', published: false, read_time: '5 menit' }

const slugify = (text) => text.toLowerCase().normalize('NFD').replace(/[^a-z0-9\s-]/g, '').trim().replace(/[\s-]+/g, '-')
// The form works on strings; the database may hold null.
const toForm = (post) => ({ ...Object.fromEntries(Object.keys(EMPTY).map(k => [k, post[k] ?? EMPTY[k]])), tags: (post.tags || []).join(', ') })

function Preview({ content }) {
  const { body, notes } = splitFootnotes(content)
  return (
    <div className="adm-preview">
      {content.trim() ? renderMarkdown(body) : <Empty>Belum ada isi.</Empty>}
      {notes.length > 0 && <ol>{notes.map(n => <li key={n.id} dangerouslySetInnerHTML={{ __html: inline(n.text) }} />)}</ol>}
    </div>
  )
}

function Editor({ post, send, onDone, onClose, setDirty }) {
  const [start] = useState(() => (post ? toForm(post) : EMPTY))
  const [form, setForm] = useState(start)
  const [ownSlug, setOwnSlug] = useState(!!post)
  const [lang, setLang] = useState('id')
  const [preview, setPreview] = useState(false)
  const [picking, setPicking] = useState(false)
  const [saving, setSaving] = useState(false)
  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }))
  const dirty = JSON.stringify(form) !== JSON.stringify(start)
  useEffect(() => { setDirty(dirty); return () => setDirty(false) }, [dirty, setDirty])

  const en = lang === 'en'
  const key = (name) => (en ? `${name}_en` : name)
  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    const body = { ...form, tags: form.tags.split(',').map(t => t.trim()).filter(Boolean), ...(post && { id: post.id }) }
    const ok = await send('/api/blog-posts', post ? 'PUT' : 'POST', body, form.published ? 'Artikel tersimpan dan tampil di blog.' : 'Draf tersimpan.')
    setSaving(false)
    if (ok) onDone()
  }

  return (
    <>
      <form onSubmit={save} className="adm-form">
        <Head2 title={post ? 'Edit artikel' : 'Artikel baru'} note={dirty ? 'Ada perubahan yang belum disimpan.' : undefined}>
          <button type="button" className="dash-button is-quiet" onClick={onClose}>Tutup</button>
          <button type="submit" className="dash-button" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
        </Head2>

        <section className="dash-card">
          <Field label="Judul (Indonesia), wajib"><input className="adm-input" value={form.title} required maxLength={500} onChange={e => setForm(f => ({ ...f, title: e.target.value, slug: ownSlug ? f.slug : slugify(e.target.value) }))} /></Field>
          <Field label="Judul (Inggris)"><input className="adm-input" value={form.title_en} maxLength={500} onChange={set('title_en')} /></Field>
          <Field label="Alamat artikel, wajib" hint={post?.published && form.slug !== start.slug ? 'Tautan lama ke artikel ini akan mati kalau alamatnya diganti.' : `aksarabali.org/blog/${form.slug || '...'}/`}>
            <input className="adm-input" value={form.slug} required maxLength={200} pattern="[a-z0-9]+(-[a-z0-9]+)*" title="Huruf kecil, angka, dan tanda hubung" onChange={e => { setOwnSlug(true); set('slug')(e) }} />
          </Field>
          <div className="adm-row">
            <Field label="Status"><select className="adm-input" value={String(!!form.published)} onChange={e => setForm(f => ({ ...f, published: e.target.value === 'true' }))}><option value="false">Draf</option><option value="true">Terbit</option></select></Field>
            <Field label="Kategori"><select className="adm-input" value={form.category} onChange={set('category')}>{[...new Set([...CATEGORIES, form.category])].map(c => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Waktu baca"><input className="adm-input" value={form.read_time} maxLength={40} onChange={set('read_time')} /></Field>
          </div>
          <Field label="Tag, pisahkan dengan koma"><input className="adm-input" value={form.tags} onChange={set('tags')} placeholder="aksara bali, budaya" /></Field>
        </section>

        <section className="dash-card">
          <div className="adm-bar">
            <div className="adm-pills" role="group" aria-label="Bahasa isi">
              <button type="button" aria-pressed={!en} onClick={() => setLang('id')}>Indonesia</button>
              <button type="button" aria-pressed={en} onClick={() => setLang('en')}>Inggris</button>
            </div>
            <div className="adm-pills" role="group" aria-label="Tampilan isi">
              <button type="button" aria-pressed={!preview} onClick={() => setPreview(false)}>Tulis</button>
              <button type="button" aria-pressed={preview} onClick={() => setPreview(true)}>Pratinjau</button>
            </div>
          </div>
          {preview ? <Preview content={form[key('content')]} /> : (
            <>
              <Field label={`Ringkasan (${en ? 'Inggris' : 'Indonesia'})`} hint={`${form[key('excerpt')].length} karakter. Google biasanya menampilkan sekitar 155.`}><textarea className="adm-input" rows={3} value={form[key('excerpt')]} onChange={set(key('excerpt'))} /></Field>
              <Field label={en ? 'Isi (Inggris)' : 'Isi (Indonesia), wajib'} hint="Markdown: ## subjudul, **tebal**, - daftar, | tabel |, [^1] catatan kaki."><textarea className="adm-input is-code" rows={22} value={form[key('content')]} onChange={set(key('content'))} /></Field>
            </>
          )}
        </section>

        <section className="dash-card">
          <h2 className="dash-card__title">Foto</h2>
          {form.image_url && <img src={form.image_url} alt="Foto artikel saat ini" className="adm-cover" />}
          <button type="button" className="dash-button is-quiet" onClick={() => setPicking(true)}><ImageIcon size={16} /> Cari di Unsplash</button>
          <Field label="URL foto"><input className="adm-input" value={form.image_url} onChange={set('image_url')} /></Field>
          <div className="adm-row">
            <Field label="Fotografer"><input className="adm-input" value={form.image_credit} onChange={set('image_credit')} /></Field>
            <Field label="Profil fotografer"><input className="adm-input" value={form.image_credit_url} onChange={set('image_credit_url')} placeholder="https://" /></Field>
            <Field label="Halaman asal foto"><input className="adm-input" value={form.image_source_url} onChange={set('image_source_url')} placeholder="https://" /></Field>
          </div>
        </section>
      </form>
      {picking && <PhotoPicker onClose={() => setPicking(false)} onPick={p => {
        setForm(f => ({ ...f, image_url: p.url, image_credit: p.author, image_credit_url: p.authorUrl, image_source_url: p.link }))
        setPicking(false)
      }} />}
    </>
  )
}

export default function Blog({ report, send, setDirty, guard }) {
  const { data, busy, reload } = useLoad('/api/blog-posts', report)
  const [editing, setEditing] = useState(null) // null, 'new' or a post
  const [removing, setRemoving] = useState(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const open = (post) => { setEditing(post); window.scrollTo(0, 0) }

  if (editing) {
    return <Editor post={editing === 'new' ? null : editing} send={send} setDirty={setDirty}
      onClose={() => guard(() => setEditing(null))} onDone={() => { setEditing(null); reload() }} />
  }

  const posts = data || []
  const shown = posts.filter(p => (status === 'all' || !!p.published === (status === 'live')) && has(`${p.title} ${p.title_en || ''} ${p.slug} ${p.category}`, search))
  const live = posts.filter(p => p.published).length
  const toggle = async (p) => { if (await send('/api/blog-posts', 'PUT', { id: p.id, published: !p.published }, p.published ? 'Artikel disembunyikan.' : 'Artikel diterbitkan.')) reload() }

  return (
    <>
      <Head2 title="Blog" busy={busy} onReload={reload}><button type="button" className="dash-button" onClick={() => open('new')}><Plus size={16} /> Artikel baru</button></Head2>
      <Filters search={search} onSearch={setSearch} placeholder="Cari judul, alamat, atau kategori" value={status} onChange={setStatus}
        options={[['all', 'Semua', posts.length], ['live', 'Terbit', live], ['draft', 'Draf', posts.length - live]]} />
      {!data ? busy && <Empty>Memuat...</Empty> : shown.length === 0 ? <Empty>{posts.length ? 'Tidak ada artikel yang cocok.' : 'Belum ada artikel. Tulis yang pertama lewat tombol Artikel baru.'}</Empty> : (
        <ul className="adm-list">
          {shown.map(p => (
            <li key={p.id}>
              {p.image_url ? <img src={p.image_url} alt="" loading="lazy" /> : <span className="adm-noimage" aria-hidden="true"><ImageIcon size={20} /></span>}
              <div className="adm-list__main">
                <h2>{p.title}</h2>
                <p><span className={`adm-tag ${p.published ? 'is-ok' : 'is-warn'}`}>{p.published ? 'Terbit' : 'Draf'}</span> {p.category} · {p.read_time} · diubah {time(p.updated_at)}{!p.content_en && ' · belum ada versi Inggris'}</p>
              </div>
              <div className="adm-actions">
                <button type="button" className="dash-button" onClick={() => open(p)}>Edit</button>
                {p.published && <a className="dash-button is-quiet" href={`/blog/${p.slug}/`} target="_blank" rel="noreferrer">Lihat</a>}
                <button type="button" className="dash-button is-quiet" onClick={() => toggle(p)}>{p.published ? 'Sembunyikan' : 'Terbitkan'}</button>
                <button type="button" className="dash-button is-quiet adm-remove" onClick={() => setRemoving(p)}>Hapus</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {removing && <Confirm title="Hapus artikel?" text={`"${removing.title}" dihapus permanen dan tidak bisa dikembalikan.`} action="Hapus artikel" onClose={() => setRemoving(null)}
        onConfirm={async () => { if (await send('/api/blog-posts', 'DELETE', { id: removing.id }, 'Artikel dihapus.')) reload() }} />}
    </>
  )
}
