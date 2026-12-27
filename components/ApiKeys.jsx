import { useCallback, useEffect, useState } from 'react'
import { BookOpen, Download, KeyRound } from 'lucide-react'
import { apiFetch } from '../utils/api'
import { responseError } from '../utils/errors'

const MCP = 'https://aksarabali.org/api/mcp/'
export const SKILL = 'https://github.com/doniwirawan/aksara-bali/tree/master/skills/aksara-bali'
export const SKILL_ZIP = '/api/skill/' // counts the download, then sends the file
export const SKILL_INSTALL = 'npx skills add doniwirawan/aksara-bali --skill aksara-bali'

const T = {
  id: {
    title: 'Asisten AI (MCP)', connect: 'Dengan MCP, asisten AI memakai konverter dan kamus ini langsung. Buat kunci dulu, lalu tambahkan alamat MCP di asisten Anda.',
    keys: '1. Buat kunci', lede: 'Kunci menghubungkan asisten ke akun Anda dan punya hak yang sama, jadi jangan dibagikan. Batasnya 300 panggilan per jam.',
    add: '2. Tambahkan ke asisten', address: 'Tambahkan konektor khusus dengan alamat ini:', header: 'Isi header Authorization dengan:', orClaude: 'Atau di Claude Code, cukup satu perintah:',
    skill: 'Skill', skillText: 'Skill mengajari asisten AI kapan menerjemahkan, kapan mengonversi, dan tingkat tutur mana yang dipakai. Bisa dipakai tanpa akun. Unduh lalu unggah ke asisten Anda, atau pasang dengan perintah ini:', download: 'Unduh skill (.zip)', github: 'Lihat di GitHub',
    docs: 'Daftar alat dan REST API', name: 'Nama kunci', placeholder: 'mis. Laptop', make: 'Buat kunci', copy: 'Salin', copied: 'Tersalin',
    once: 'Salin sekarang. Kunci ini tidak akan ditampilkan lagi. Langkah 2 sudah memakainya.', none: 'Belum ada kunci.', never: 'belum dipakai', used: 'dipakai',
    remove: 'Hapus', sure: 'Yakin hapus?', yours: 'KUNCI_ANDA',
  },
  en: {
    title: 'AI assistants (MCP)', connect: 'With MCP, an AI assistant uses this converter and dictionary directly. Create a key first, then add the MCP address to your assistant.',
    keys: '1. Create a key', lede: 'A key connects the assistant to your account and can do what your account can, so keep it private. The limit is 300 calls an hour.',
    add: '2. Add it to your assistant', address: 'Add a custom connector with this address:', header: 'Set the Authorization header to:', orClaude: 'Or in Claude Code, one command does it:',
    skill: 'Skill', skillText: 'The skill teaches an AI assistant when to translate, when to convert, and which speech level to use. It works without an account. Download it and upload it to your assistant, or install it with this command:', download: 'Download skill (.zip)', github: 'View on GitHub',
    docs: 'Tool list and REST API', name: 'Key name', placeholder: 'e.g. Laptop', make: 'Create key', copy: 'Copy', copied: 'Copied',
    once: 'Copy it now. This key will not be shown again. Step 2 already uses it.', none: 'No keys yet.', never: 'never used', used: 'used',
    remove: 'Delete', sure: 'Really delete?', yours: 'YOUR_KEY',
  },
}

function Copyable({ text, t }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="dash-copy">
      <code>{text}</code>
      <button type="button" className="dash-button is-quiet" onClick={() => navigator.clipboard?.writeText(text).then(() => setCopied(true), () => {})}>{copied ? t.copied : t.copy}</button>
    </div>
  )
}

export function SkillCard({ locale }) {
  const t = T[locale === 'en' ? 'en' : 'id']
  return (
    <section id="skill" className="dash-card">
      <h2 className="dash-card__title"><BookOpen size={18} /> {t.skill}</h2>
      <p className="dash-note">{t.skillText}</p>
      <Copyable text={SKILL_INSTALL} t={t} />
      <div className="dash-links">
        <a href={SKILL_ZIP} download="aksara-bali.zip" data-track="skill-download" className="dash-button"><Download size={16} /> {t.download}</a>
        <a href={SKILL} target="_blank" rel="noopener noreferrer" className="dash-button is-quiet">{t.github}</a>
      </div>
    </section>
  )
}

export default function ApiKeys({ locale }) {
  const lang = locale === 'en' ? 'en' : 'id'
  const t = T[lang]
  const [keys, setKeys] = useState([])
  const [name, setName] = useState('')
  const [made, setMade] = useState('')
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

  const bearer = `Bearer ${made || t.yours}`

  return (
    <section id="api" className="dash-card">
      <h2 className="dash-card__title"><KeyRound size={18} /> {t.title}</h2>
      <p className="dash-note">{t.connect}</p>

      <h3 className="dash-step">{t.keys}</h3>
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
          <Copyable text={made} t={t} key={made} />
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

      <h3 className="dash-step">{t.add}</h3>
      <p className="dash-note">{t.address}</p>
      <Copyable text={MCP} t={t} />
      <p className="dash-note">{t.header}</p>
      <Copyable text={bearer} t={t} key={`h${made}`} />
      <p className="dash-note">{t.orClaude}</p>
      <Copyable text={`claude mcp add --transport http aksara-bali ${MCP} --header "Authorization: ${bearer}"`} t={t} key={`c${made}`} />
      <p className="dash-links"><a href="/developers/">{t.docs}</a></p>
    </section>
  )
}
