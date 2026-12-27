import { useCallback, useEffect, useRef, useState } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { Activity, BarChart3, Eye, EyeOff, HelpCircle, KeyRound, Languages, Mail, Moon, PenLine, Sun, Users, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { apiFetch } from '../../utils/api'
import { errorText, responseError } from '../../utils/errors'
import AiUsage from '../../components/admin/AiUsage'
import Accounts from '../../components/admin/Accounts'
import Blog from '../../components/admin/Blog'
import Emails from '../../components/admin/Emails'
import Faq from '../../components/admin/Faq'
import Overview from '../../components/admin/Overview'
import Suggestions from '../../components/admin/Suggestions'
import Visits from '../../components/admin/Visits'
import { Confirm } from '../../components/admin/shared'

// badge: the count in /api/admin-overview that waits behind this page
const TABS = [
  { key: 'stats', label: 'Ringkasan', icon: BarChart3, Page: Overview },
  { key: 'analytics', label: 'Kunjungan', icon: Activity, Page: Visits },
  { key: 'kamus', label: 'Usulan kamus', icon: Languages, Page: Suggestions, badge: 'suggestions' },
  { key: 'blog', label: 'Blog', icon: PenLine, Page: Blog },
  { key: 'faq', label: 'FAQ', icon: HelpCircle, Page: Faq },
  { key: 'users', label: 'Pengguna', icon: Users, Page: Accounts, badge: 'applications' },
  { key: 'email', label: 'Email', icon: Mail, Page: Emails },
  { key: 'api', label: 'AI dan API', icon: KeyRound, Page: AiUsage },
]

function SignIn() {
  const { signIn, signOut } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { data, error: failed } = await signIn(email, password)
    if (failed) setError(failed.message)
    else if (!data.user.admin) { await signOut(); setError(errorText('notAdmin')) }
    setBusy(false)
  }
  return (
    <main className="adm-signin">
      <form className="dash-card adm-form" onSubmit={submit}>
        <h1>Masuk sebagai admin</h1>
        <label className="adm-field"><span>Email</span><input type="email" className="adm-input" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required autoFocus /></label>
        <label className="adm-field"><span>Password</span>
          <span className="adm-password">
            <input type={show ? 'text' : 'password'} className="adm-input" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required />
            <button type="button" className="adm-icon" onClick={() => setShow(v => !v)} aria-label={show ? 'Sembunyikan password' : 'Tampilkan password'}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </span>
        </label>
        {error && <p role="alert" className="dash-problem">{error}</p>}
        <button type="submit" className="dash-button" disabled={busy}>{busy ? 'Memeriksa...' : 'Masuk'}</button>
        <p className="dash-links"><a href="/auth/forgot-password/">Lupa password</a><a href="/">Ke beranda</a></p>
      </form>
    </main>
  )
}

function Panel() {
  const router = useRouter()
  const { user, signOut } = useAuth()
  const [dark, setDark] = useState(false)
  const [problem, setProblem] = useState('')
  const [notice, setNotice] = useState('')
  const [overview, setOverview] = useState(null)
  const [leaving, setLeaving] = useState(null)
  const dirty = useRef(false)
  const nav = useRef(null)
  const active = TABS.find(t => t.key === router.query.tab) || TABS[0]

  useEffect(() => { setDark(document.documentElement.getAttribute('data-bs-theme') === 'dark') }, [])
  // On a phone the menu is a strip that scrolls sideways: keep the current page in
  // view, also once badges and the web font have changed the widths.
  useEffect(() => {
    const center = () => {
      const link = nav.current?.querySelector('[aria-current]')
      if (link) nav.current.scrollLeft = link.offsetLeft - (nav.current.clientWidth - link.offsetWidth) / 2
    }
    center()
    document.fonts?.ready.then(center)
  }, [active.key, overview])
  const toggleDark = () => {
    const next = !dark
    setDark(next)
    if (next) document.documentElement.setAttribute('data-bs-theme', 'dark')
    else document.documentElement.removeAttribute('data-bs-theme')
    try { localStorage.setItem('aksara-dark-mode', String(next)) } catch { /* private mode */ }
  }

  const refresh = useCallback(async () => {
    const res = await apiFetch(`/api/admin-overview?tz=${-new Date().getTimezoneOffset()}`).catch(() => null)
    if (res?.ok) setOverview(await res.json())
    else setProblem(`Data gagal dimuat. ${await responseError(res)}`)
  }, [])
  useEffect(() => { refresh() }, [refresh])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 4000)
    return () => clearTimeout(timer)
  }, [notice])

  // Resolves true when the change was saved.
  const send = useCallback(async (url, method, body, done) => {
    setProblem('')
    setNotice('')
    const res = await apiFetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null)
    if (res?.ok) { setNotice(done); refresh() }
    else setProblem(`${method === 'DELETE' ? 'Belum terhapus.' : 'Belum tersimpan.'} ${await responseError(res)}`)
    return !!res?.ok
  }, [refresh])

  // Unsaved text in an editor: ask before throwing it away.
  const setDirty = useCallback((value) => { dirty.current = value }, [])
  const guard = (leave) => { if (dirty.current) setLeaving(() => leave); else leave() }
  useEffect(() => {
    const onUnload = (e) => { if (dirty.current) e.preventDefault() }
    window.addEventListener('beforeunload', onUnload)
    return () => window.removeEventListener('beforeunload', onUnload)
  }, [])

  const go = (key) => guard(() => {
    setProblem('')
    setNotice('')
    router.push({ pathname: '/admin', query: { tab: key } }, undefined, { shallow: true })
  })

  return (
    <div className="adm">
      <header className="adm-top">
        <a href="/" className="adm-brand"><span lang="ban-Bali">ᬅᬓ᭄ᬱᬭ</span> Admin</a>
        <span className="adm-who">{user.email}</span>
        <button type="button" className="adm-icon" onClick={toggleDark} aria-label={dark ? 'Pakai tema terang' : 'Pakai tema gelap'}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
        <button type="button" className="dash-button is-quiet" onClick={() => guard(signOut)}>Keluar</button>
      </header>
      <nav ref={nav} className="adm-nav" aria-label="Halaman admin">
        {TABS.map(({ key, label, icon: Icon, badge }) => (
          <a key={key} href={`/admin/?tab=${key}`} aria-current={active.key === key ? 'page' : undefined}
            onClick={e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); go(key) }}>
            <Icon size={18} /> {label}{overview?.[badge] > 0 && <b aria-label={`${overview[badge]} menunggu`}>{overview[badge]}</b>}
          </a>
        ))}
      </nav>
      <main className="adm-main">
        {problem && <div role="alert" className="dash-problem adm-message"><span>{problem}</span><button type="button" className="adm-icon" onClick={() => setProblem('')} aria-label="Tutup"><X size={18} /></button></div>}
        <div role="status">{notice && <p className="adm-message is-ok">{notice}</p>}</div>
        <active.Page key={active.key} report={setProblem} send={send} overview={overview} refresh={refresh} go={go} guard={guard} setDirty={setDirty} me={user.email} />
      </main>
      {leaving && <Confirm title="Buang perubahan?" text="Perubahan yang belum disimpan akan hilang." action="Buang perubahan" onClose={() => setLeaving(null)}
        onConfirm={async () => { dirty.current = false; leaving() }} />}
    </div>
  )
}

export default function AdminPage() {
  const { loading, isAdmin } = useAuth()
  return (
    <>
      <Head>
        <title>Admin | Aksara Bali</title>
        <meta name="robots" content="noindex" />
      </Head>
      {loading ? <div className="dash-loading">Memuat...</div> : isAdmin ? <Panel /> : <SignIn />}
    </>
  )
}
