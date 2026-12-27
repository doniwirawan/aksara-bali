import { useCallback, useEffect, useState } from 'react'
import { apiFetch, postJson } from '../../utils/api'
import { responseError } from '../../utils/errors'
import { Dialog, Empty } from './shared'

export default function PhotoPicker({ onPick, onClose }) {
  const [text, setText] = useState('')
  const [search, setSearch] = useState({ query: 'bali', page: 1 })
  const [photos, setPhotos] = useState([])
  const [busy, setBusy] = useState(true)
  const [problem, setProblem] = useState('')

  const load = useCallback(async ({ query, page }) => {
    setBusy(true)
    setProblem('')
    const res = await apiFetch(`/api/unsplash-search?query=${encodeURIComponent(query)}&page=${page}&per_page=12`).catch(() => null)
    if (res?.ok) {
      const found = (await res.json()).photos
      setPhotos(old => (page === 1 ? found : [...old, ...found]))
    } else setProblem(await responseError(res))
    setBusy(false)
  }, [])
  useEffect(() => { load(search) }, [load, search])

  const pick = (photo) => {
    onPick(photo)
    // Unsplash asks to be told when a photo is used.
    if (photo.downloadLocation) postJson('/api/unsplash-download', { downloadLocation: photo.downloadLocation }).catch(() => {})
  }

  return (
    <Dialog title="Cari foto di Unsplash" onClose={onClose} wide>
      <form className="adm-filters" onSubmit={e => { e.preventDefault(); setSearch({ query: text.trim() || 'bali', page: 1 }) }}>
        <input type="search" className="adm-input" value={text} onChange={e => setText(e.target.value)} placeholder="temple, rice terrace, lontar" aria-label="Kata kunci foto, dalam bahasa Inggris" autoFocus />
        <button type="submit" className="dash-button" disabled={busy}>Cari</button>
      </form>
      {problem && <p role="alert" className="dash-problem">{problem}</p>}
      {photos.length === 0 && !problem && <Empty>{busy ? 'Memuat foto...' : 'Tidak ada foto yang cocok. Coba kata lain dalam bahasa Inggris.'}</Empty>}
      <div className="adm-photos">
        {photos.map(p => (
          <button key={p.id} type="button" onClick={() => pick(p)}><img src={p.thumb} alt={p.alt || 'Foto tanpa keterangan'} loading="lazy" /><span>{p.author}</span></button>
        ))}
      </div>
      {photos.length > 0 && <button type="button" className="dash-button is-quiet" disabled={busy} onClick={() => setSearch(s => ({ ...s, page: s.page + 1 }))}>{busy ? 'Memuat...' : 'Muat lebih banyak'}</button>}
    </Dialog>
  )
}
