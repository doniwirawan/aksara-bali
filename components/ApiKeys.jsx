import { useCallback, useEffect, useState } from 'react'
import { Download, KeyRound } from 'lucide-react'
import { apiFetch } from '../utils/api'
import { responseError } from '../utils/errors'

const MCP = 'https://aksarabali.org/api/mcp/'
export const SKILL = 'https://github.com/doniwirawan/aksara-bali/tree/master/skills/aksara-bali'
export const SKILL_ZIP = '/skills/aksara-bali.zip'
export const SKILL_INSTALL = 'npx skills add doniwirawan/aksara-bali --skill aksara-bali'

const T = {
  id: {
    title: 'Asisten AI dan API', connect: 'Pakai konverter dan kamus langsung dari asisten AI. Tambahkan alamat MCP ini sebagai konektor:', orClaude: 'Atau di Claude Code:', skill: 'Skill', skillText: 'Skill mengajari asisten AI kapan menerjemahkan, kapan mengonversi, dan tingkat tutur mana yang dipakai. Unduh lalu unggah ke asisten Anda, atau pasang dengan perintah ini:', download: 'Unduh skill (.zip)', github: 'Lihat di GitHub', keys: 'Kunci API',
    lede: 'Tanpa kunci, data publik sudah bisa dipakai. Buat kunci untuk bertindak atas nama Anda. Kunci punya hak yang sama dengan akun Anda, jadi jangan dibagikan.',
    docs: 'Cara memakai API dan MCP', name: 'Nama kunci', placeholder: 'mis. Laptop', make: 'Buat kunci', copy: 'Salin', copied: 'Tersalin',
    once: 'Salin sekarang. Kunci ini tidak akan ditampilkan lagi.', none: 'Belum ada kunci.', never: 'belum pernah dipakai', used: 'dipakai',
    remove: 'Hapus', sure: 'Yakin hapus?',
  },
  en: {
    title: 'AI assistants and API', connect: 'Use the converter and dictionary straight from an AI assistant. Add this MCP address as a connector:', orClaude: 'Or in Claude Code:', skill: 'Skill', skillText: 'The skill teaches an AI assistant when to translate, when to convert, and which speech level to use. Download it and upload it to your assistant, or install it with this command:', download: 'Download skill (.zip)', github: 'View on GitHub', keys: 'API keys',
    lede: 'Public data works without a key. Create one to act under your account. A key can do what your account can, so keep it private.',
    docs: 'How to use the API and MCP', name: 'Key name', placeholder: 'e.g. Laptop', make: 'Create key', copy: 'Copy', copied: 'Copied',
    once: 'Copy it now. This key will not be shown again.', none: 'No keys yet.', never: 'never used', used: 'used',
    remove: 'Delete', sure: 'Really delete?',
  },
}

export default function ApiKeys({ locale }) {
  const lang = locale === 'en' ? 'en' : 'id'
  const t = T[lang]
  const [keys, setKeys] = useState([])
  const [name, setName] = useState('')
  const [made, setMade] = useState('')
  const [copied, setCopied] = useState('')
  const [removing, setRemoving] = useState(null)
  const [problem, setProblem] = useState('')

  const send = useCallback(async (method, body) => {
    const res = await apiFetch('/api/keys', body && {
      method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    }).catch(() => null)
    setProblem(res?.ok ? '' : await responseError(res, lang))
    return res?.ok ? res.json() : null
  }, [lang])
  const load = useCallback(async () => { const list = await send('GET'); if (list) setKeys(list) }, [send])
  useEffect(() => { load() }, [load])

  const make = async (e) => {
    e.preventDefault()
    const key = await send('POST', { name })
    if (!key) return
    setMade(key.key)
    setName('')
    load()
  }
  const remove = async (id) => {
    if (removing !== id) return setRemoving(id)
    setRemoving(null)
    if (await send('DELETE', { id })) load()
  }

  const copyable = (text) => (
    <div className="dash-copy">
      <code>{text}</code>
      <button type="button" className="dash-button is-quiet" onClick={() => navigator.clipboard?.writeText(text).then(() => setCopied(text), () => {})}>{copied === text ? t.copied : t.copy}</button>
    </div>
  )

  return (
    <section id="api" className="dash-card">
      <h2 className="dash-card__title"><KeyRound size={18} /> {t.title}</h2>
      <p className="dash-note">{t.connect}</p>
      {copyable(MCP)}
      <p className="dash-note">{t.orClaude}</p>
      {copyable(`claude mcp add --transport http aksara-bali ${MCP}${made && ` --header "Authorization: Bearer ${made}"`}`)}
      <p className="dash-links"><a href="/developers/">{t.docs}</a></p>

      <h3 className="dash-card__title">{t.skill}</h3>
      <p className="dash-note">{t.skillText}</p>
      {copyable(SKILL_INSTALL)}
      <p className="dash-links">
        <a href={SKILL_ZIP} download data-track="skill-download" className="dash-button"><Download size={16} /> {t.download}</a>
        <a href={SKILL} target="_blank" rel="noopener noreferrer" className="dash-button is-quiet">{t.github}</a>
      </p>

      <h3 className="dash-card__title">{t.keys}</h3>
      <p className="dash-note">{t.lede}</p>
      <form onSubmit={make} className="dash-form">
        <label>{t.name}
          <input value={name} onChange={e => setName(e.target.value)} placeholder={t.placeholder} maxLength={60} required />
        </label>
        <button type="submit" className="dash-button">{t.make}</button>
      </form>
      {problem && <p role="alert" className="dash-problem">{problem}</p>}
      {made && (
        <div className="dash-key" role="status">
          <p>{t.once}</p>
          {copyable(made)}
        </div>
      )}
      {keys.length === 0 ? <p className="dash-note">{t.none}</p> : (
        <ul className="dash-list">
          {keys.map(k => (
            <li key={k.id}>
              <span><strong>{k.name}</strong><small>{k.last_used_at ? `${t.used} ${new Date(k.last_used_at).toLocaleDateString(lang)}` : t.never}</small></span>
              <button type="button" className="dash-button is-quiet" onClick={() => remove(k.id)} onBlur={() => setRemoving(null)}>{removing === k.id ? t.sure : t.remove}</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
