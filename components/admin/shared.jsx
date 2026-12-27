import { useCallback, useEffect, useRef, useState } from 'react'
import { RefreshCw, X } from 'lucide-react'
import { apiFetch } from '../../utils/api'
import { responseError } from '../../utils/errors'

export const day = (iso) => (iso ? new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '–')
export const time = (iso) => (iso ? new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '–')
export const number = (n) => (n === undefined || n === null ? '–' : Number(n).toLocaleString('id-ID'))
export const duration = (s) => (s === null || s === undefined ? '–' : s < 60 ? `${s} dtk` : s < 3600 ? `${Math.floor(s / 60)} mnt ${s % 60} dtk` : `${Math.floor(s / 3600)} jam ${Math.floor(s % 3600 / 60)} mnt`)
export const has = (text, search) => text.toLowerCase().includes(search.trim().toLowerCase())

// GET url on mount. `data` stays null until the first answer, and a failed
// refresh keeps what is on screen.
export function useLoad(url, report) {
  const [data, setData] = useState(null)
  const [busy, setBusy] = useState(true)
  const reload = useCallback(async () => {
    setBusy(true)
    const res = await apiFetch(url).catch(() => null)
    if (res?.ok) setData(await res.json())
    else report(`Data gagal dimuat. ${await responseError(res)}`)
    setBusy(false)
  }, [url, report])
  useEffect(() => { reload() }, [reload])
  return { data, busy, reload }
}

export function Head2({ title, note, busy, onReload, children }) {
  return (
    <header className="adm-head">
      <div>
        <h1>{title}</h1>
        {note && <p className="dash-note">{note}</p>}
      </div>
      <div className="adm-actions">
        {children}
        {onReload && <button type="button" className="dash-button is-quiet" onClick={onReload} disabled={busy}><RefreshCw size={16} /> {busy ? 'Memuat...' : 'Perbarui'}</button>}
      </div>
    </header>
  )
}

export function Stats({ items }) {
  return <dl className="dash-stats">{items.map(([value, label]) => <div key={label}><dt>{label}</dt><dd>{typeof value === 'number' ? number(value) : value ?? '–'}</dd></div>)}</dl>
}

// Search box plus filter buttons: options = [[key, label, count], ...]
export function Filters({ search, onSearch, placeholder, options, value, onChange }) {
  return (
    <div className="adm-filters">
      {onSearch && <input type="search" className="adm-input" value={search} onChange={e => onSearch(e.target.value)} placeholder={placeholder} aria-label={placeholder} />}
      {options && (
        <div className="adm-pills" role="group" aria-label="Saring">
          {options.map(([key, label, count]) => (
            <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}>{label}{count !== undefined && <span>{number(count)}</span>}</button>
          ))}
        </div>
      )}
    </div>
  )
}

export function Field({ label, hint, children }) {
  return <label className="adm-field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
}

export const Empty = ({ children }) => <p className="adm-empty">{children}</p>

export function Ranking({ title, items, empty, label }) {
  const max = Math.max(...items.map(i => i.count), 1)
  return (
    <section className="dash-card">
      <h2 className="dash-card__title">{title}</h2>
      {items.length === 0 ? <Empty>{empty}</Empty> : (
        <ol className="adm-rank">
          {items.map(i => <li key={i.name}><span>{label ? label(i.name) : i.name}</span><b>{number(i.count)}</b><i aria-hidden="true" style={{ width: `${i.count / max * 100}%` }} /></li>)}
        </ol>
      )}
    </section>
  )
}

// Native <dialog>: focus trap, Escape and backdrop come with it.
export function Dialog({ title, onClose, wide, children }) {
  const ref = useRef(null)
  useEffect(() => { ref.current.showModal() }, [])
  return (
    <dialog ref={ref} className={`adm-dialog${wide ? ' is-wide' : ''}`} aria-label={title} onCancel={e => { e.preventDefault(); onClose() }} onClose={onClose}
      onClick={e => { if (e.target === ref.current) onClose() }}>
      <div className="adm-dialog__body">
        <div className="adm-dialog__head">
          <h2>{title}</h2>
          <button type="button" className="adm-icon" onClick={onClose} aria-label="Tutup"><X size={20} /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export function Confirm({ title, text, action, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false)
  return (
    <Dialog title={title} onClose={onClose}>
      <p>{text}</p>
      <div className="adm-actions">
        <button type="button" className="dash-button is-quiet" onClick={onClose} disabled={busy} autoFocus>Batal</button>
        <button type="button" className="dash-button adm-danger" disabled={busy} onClick={async () => { setBusy(true); await onConfirm(); onClose() }}>{busy ? 'Memproses...' : action}</button>
      </div>
    </Dialog>
  )
}
