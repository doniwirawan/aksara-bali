import { useState, useEffect, useCallback, useRef } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { useAuth } from '../../context/AuthContext'
import { errorText, responseError } from '../../utils/errors'
import ApiKeys from '../../components/ApiKeys'
import {
  BarChart3, PenLine, HelpCircle, Users, RefreshCw, Zap, Target, Flame,
  CheckCircle, ClipboardList, X, Image as ImageIcon, Clock, Trash2, Eye, EyeOff,
  MousePointerClick, Activity, Moon, Sun, Download, Languages, Mail, KeyRound,
} from 'lucide-react'

const BLOG_CATEGORIES = ['Sejarah & Budaya', 'Panduan Belajar', 'Linguistik', 'Naskah Kuno', 'Teknologi & Budaya', 'Umum']
const FAQ_CATEGORIES = ['Tentang Aksara Bali', 'Cara Menggunakan Konverter', 'Fitur Latihan', 'Teknis & Kompatibilitas', 'Budaya & Sejarah', 'Umum']

function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').trim()
}

const EMPTY_POST = { slug: '', title: '', title_en: '', excerpt: '', excerpt_en: '', content: '', content_en: '', category: 'Umum', tags: '', image_url: '', image_credit: '', image_credit_url: '', image_source_url: '', published: false, read_time: '5 menit' }
const EMPTY_FAQ = { category: 'Umum', question: '', answer: '', sort_order: 0, published: true }

export default function AdminDashboard() {
  const router = useRouter()
  const { user, isAdmin: authenticated, signIn, signOut } = useAuth()
  const adminEmail = user?.email || ''
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('stats')
  const [darkMode, setDarkMode] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem('aksara-dark-mode')
    if (saved !== null) setDarkMode(saved === 'true')
  }, [])
  const toggleDark = () => { const n = !darkMode; setDarkMode(n); localStorage.setItem('aksara-dark-mode', String(n)) }

  // Theme palette
  const th = darkMode
    ? { pageBg: '#0f0f1a', cardBg: '#1a1a2e', text: '#e8e8e8', muted: '#9aa', border: '#2a2a3e', inputBg: '#12121f', headerBg: '#14141f', rowBorder: '#23233a' }
    : { pageBg: '#f5f5f0', cardBg: '#ffffff', text: '#1a1a1a', muted: '#888', border: '#e0e0d8', inputBg: '#ffffff', headerBg: '#ffffff', rowBorder: '#f0f0f0' }

  // Stats
  const [stats, setStats] = useState(null)
  const [quizStats, setQuizStats] = useState(null)
  const [writingStats, setWritingStats] = useState(null)
  const [eventStats, setEventStats] = useState(null)
  const [statsLoading, setStatsLoading] = useState(false)

  // Blog
  const [blogPosts, setBlogPosts] = useState([])
  const [blogLoading, setBlogLoading] = useState(false)
  const [blogForm, setBlogForm] = useState(EMPTY_POST)
  const [editingBlog, setEditingBlog] = useState(null) // id or null
  const [showBlogForm, setShowBlogForm] = useState(false)
  const [blogSaving, setBlogSaving] = useState(false)

  // FAQ
  const [faqItems, setFaqItems] = useState([])
  const [faqLoading, setFaqLoading] = useState(false)
  const [faqForm, setFaqForm] = useState(EMPTY_FAQ)
  const [editingFaq, setEditingFaq] = useState(null)
  const [showFaqForm, setShowFaqForm] = useState(false)
  const [faqSaving, setFaqSaving] = useState(false)

  // Users
  const [users, setUsers] = useState([])
  const [usersLoading, setUsersLoading] = useState(false)
  const [leads, setLeads] = useState([])
  const [leadsLoading, setLeadsLoading] = useState(false)
  const [leadsCopied, setLeadsCopied] = useState(false)

  // Delete modal
  const [deleteModal, setDeleteModal] = useState(null) // { type, id, label, onConfirm }

  // Unsplash picker
  const [showPicker, setShowPicker] = useState(false)
  const [pickerQuery, setPickerQuery] = useState('')
  const [pickerPhotos, setPickerPhotos] = useState([])
  const [pickerLoading, setPickerLoading] = useState(false)
  const [pickerError, setPickerError] = useState('')
  const pickerPage = useRef(1)

  // Red bar above the tabs' content: what failed, then why.
  const [problem, setProblem] = useState('')

  // GET url into state; what is on screen stays when it fails.
  const load = useCallback(async (url, set, setBusy) => {
    setBusy(true)
    const res = await fetch(url).catch(() => null)
    if (res?.ok) set(await res.json())
    else setProblem(`Data gagal dimuat. ${await responseError(res)}`)
    setBusy(false)
  }, [])

  // Resolves true when the change was saved.
  const send = async (url, method, body) => {
    setProblem('')
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null)
    if (!res?.ok) setProblem(`${method === 'DELETE' ? 'Belum terhapus.' : 'Belum tersimpan.'} ${await responseError(res)}`)
    return !!res?.ok
  }

  // Read ?tab= query param and apply once authenticated
  useEffect(() => { setProblem('') }, [activeTab])

  useEffect(() => {
    if (!authenticated) return
    const tab = router.query.tab
    const valid = ['stats', 'analytics', 'blog', 'faq', 'kamus', 'users', 'email', 'api']
    if (tab && valid.includes(tab)) setActiveTab(tab)
  }, [authenticated, router.query.tab])

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    const { data, error: authError } = await signIn(email, password)
    if (authError) { setError(authError.message); return }
    if (!data.user.admin) {
      await signOut()
      setError(errorText('notAdmin'))
    }
  }

  // ─── Stats ────────────────────────────────────────────────
  const fetchStats = useCallback(async () => {
    setStatsLoading(true)
    const quiet = () => {}
    await Promise.all([
      load('/api/conversions/', setStats, quiet), load('/api/quiz-results/', setQuizStats, quiet),
      load('/api/writing-checks/', setWritingStats, quiet), load('/api/events/', setEventStats, quiet),
    ])
    setStatsLoading(false)
  }, [load])

  // ─── Blog ─────────────────────────────────────────────────
  const fetchBlog = useCallback(() => load('/api/blog-posts/', setBlogPosts, setBlogLoading), [load])

  const saveBlog = async (e) => {
    e.preventDefault()
    setBlogSaving(true)
    const payload = {
      ...blogForm,
      tags: blogForm.tags ? blogForm.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
    }
    const method = editingBlog ? 'PUT' : 'POST'
    if (editingBlog) payload.id = editingBlog
    if (await send('/api/blog-posts/', method, payload)) {
      setShowBlogForm(false)
      setEditingBlog(null)
      setBlogForm(EMPTY_POST)
      fetchBlog()
    }
    setBlogSaving(false)
  }

  const editBlog = (post) => {
    setBlogForm({ ...post, tags: Array.isArray(post.tags) ? post.tags.join(', ') : (post.tags || '') })
    setEditingBlog(post.id)
    setShowBlogForm(true)
  }

  const deleteBlog = (id, title) => {
    setDeleteModal({
      label: `Hapus artikel "${title}"?`,
      onConfirm: async () => {
        await send('/api/blog-posts/', 'DELETE', { id })
        fetchBlog()
      },
    })
  }

  const toggleBlogPublish = async (post) => {
    await send('/api/blog-posts/', 'PUT', { id: post.id, published: !post.published })
    fetchBlog()
  }

  // ─── Dictionary suggestions ───────────────────────────────
  const [suggestions, setSuggestions] = useState([])
  const [sugLoading, setSugLoading] = useState(false)

  const fetchSuggestions = useCallback(() => load('/api/dictionary-suggestions/', setSuggestions, setSugLoading), [load])

  const setSuggestionStatus = async (id, status) => {
    await send('/api/dictionary-suggestions/', 'PUT', { id, status })
    fetchSuggestions()
  }

  // ─── FAQ ──────────────────────────────────────────────────
  const fetchFaq = useCallback(() => load('/api/faq-items/', setFaqItems, setFaqLoading), [load])

  const saveFaq = async (e) => {
    e.preventDefault()
    setFaqSaving(true)
    const method = editingFaq ? 'PUT' : 'POST'
    const payload = editingFaq ? { ...faqForm, id: editingFaq } : faqForm
    if (await send('/api/faq-items/', method, payload)) {
      setShowFaqForm(false)
      setEditingFaq(null)
      setFaqForm(EMPTY_FAQ)
      fetchFaq()
    }
    setFaqSaving(false)
  }

  const editFaq = (item) => { setFaqForm(item); setEditingFaq(item.id); setShowFaqForm(true) }

  const saveFaqToggle = async (item) => {
    await send('/api/faq-items/', 'PUT', { id: item.id, published: !item.published })
    fetchFaq()
  }

  const deleteFaq = (id, question) => {
    setDeleteModal({
      label: `Hapus FAQ "${question}"?`,
      onConfirm: async () => {
        await send('/api/faq-items/', 'DELETE', { id })
        fetchFaq()
      },
    })
  }

  // ─── Unsplash Picker ──────────────────────────────────────
  const searchUnsplash = useCallback(async (q = '', page = 1) => {
    setPickerLoading(true)
    const query = q || pickerQuery || 'bali temple culture'
    setPickerError('')
    const res = await fetch(`/api/unsplash-search/?query=${encodeURIComponent(query)}&page=${page}&per_page=12`).catch(() => null)
    if (!res?.ok) setPickerError(await responseError(res))
    else {
      const data = await res.json()
      setPickerPhotos(prev => page === 1 ? data.photos : [...prev, ...data.photos])
    }
    setPickerLoading(false)
  }, [pickerQuery])

  const openPicker = () => {
    setShowPicker(true)
    pickerPage.current = 1
    if (pickerPhotos.length === 0) searchUnsplash('bali', 1)
  }

  const loadMorePhotos = () => {
    pickerPage.current += 1
    searchUnsplash(pickerQuery || 'bali', pickerPage.current)
  }

  const selectPhoto = async (photo) => {
    setBlogForm(f => ({
      ...f,
      image_url: photo.url,
      image_credit: photo.author,
      image_credit_url: photo.authorUrl,
      image_source_url: photo.link,
    }))
    setShowPicker(false)
    // Trigger download event as required by Unsplash API guidelines
    if (photo.downloadLocation) {
      fetch('/api/unsplash-download/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ downloadLocation: photo.downloadLocation }),
      }).catch(() => {})
    }
  }

  useEffect(() => {
    if (!authenticated) return
    fetchStats()
  }, [authenticated, fetchStats])

  const fetchUsers = useCallback(() => load('/api/admin-users/', setUsers, setUsersLoading), [load])

  const fetchLeads = useCallback(() => load('/api/email-leads/', setLeads, setLeadsLoading), [load])

  // Unique addresses, newest capture first — that's the mailing list.
  const uniqueLeads = () => {
    const seen = new Map()
    for (const l of leads) if (!seen.has(l.email)) seen.set(l.email, l)
    return [...seen.values()]
  }

  // Play Console takes a comma-separated list of tester addresses, so hand over
  // exactly that — ready to paste straight into the closed-testing tester list.
  const copyLeadEmails = async () => {
    const emails = uniqueLeads().map(l => l.email).join(', ')
    try {
      await navigator.clipboard.writeText(emails)
      setLeadsCopied(true)
      setTimeout(() => setLeadsCopied(false), 2000)
    } catch {
      window.prompt('Salin email berikut:', emails)
    }
  }

  const exportLeadsCsv = () => {
    const rows = uniqueLeads()
    const csv = ['email,source,locale,created_at']
      .concat(rows.map(l => [l.email, l.source || '', l.locale || '', l.created_at].join(',')))
      .join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `email-leads-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const setUserRole = async (id, role) => {
    await send('/api/admin-users/', 'PUT', { id, role })
    fetchUsers()
  }

  const deleteUser = (id, userEmail) => {
    setDeleteModal({
      label: `Hapus akun "${userEmail}"?`,
      onConfirm: async () => {
        await send('/api/admin-users/', 'DELETE', { id })
        fetchUsers()
      },
    })
  }

  useEffect(() => {
    if (!authenticated) return
    if (activeTab === 'blog' || activeTab === 'analytics') fetchBlog()
    if (activeTab === 'faq') fetchFaq()
    if (activeTab === 'kamus') fetchSuggestions()
    if (activeTab === 'users') fetchUsers()
    if (activeTab === 'email') fetchLeads()
  }, [activeTab, authenticated])

  // ─── Styles ───────────────────────────────────────────────
  const s = {
    card: { background: th.cardBg, borderRadius: '14px', border: `1px solid ${th.border}`, padding: '20px', marginBottom: '16px', color: th.text },
    input: { width: '100%', padding: '10px 12px', borderRadius: '8px', border: `1px solid ${th.border}`, fontSize: '14px', boxSizing: 'border-box', outline: 'none', fontFamily: 'Inter, system-ui, sans-serif', background: th.inputBg, color: th.text },
    textarea: { width: '100%', padding: '10px 12px', borderRadius: '8px', border: `1px solid ${th.border}`, fontSize: '13px', boxSizing: 'border-box', outline: 'none', fontFamily: 'monospace', resize: 'vertical', background: th.inputBg, color: th.text },
    label: { display: 'block', fontSize: '12px', fontWeight: '600', color: th.muted, marginBottom: '4px', marginTop: '12px' },
    btn: (color = '#0d6efd') => ({ padding: '8px 16px', borderRadius: '8px', background: color, color: '#fff', border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: '600' }),
    btnOutline: { padding: '6px 12px', borderRadius: '8px', background: 'transparent', border: `1px solid ${th.border}`, color: th.text, cursor: 'pointer', fontSize: '13px' },
    badge: (color) => ({ padding: '2px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: '600', background: color + '20', color }),
  }

  // ─── Login ────────────────────────────────────────────────
  if (!authenticated) {
    return (
      <>
        <Head><title>Admin — Aksara Bali</title></Head>
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: th.pageBg, color: th.text, fontFamily: 'Inter, system-ui, sans-serif' }}>
          <div style={{ padding: '40px', borderRadius: '16px', background: th.cardBg, border: `1px solid ${th.border}`, width: '360px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <div style={{ textAlign: 'center', marginBottom: '28px' }}>
              <img src="/icons/android-chrome-192x192.png" alt="Aksara Bali" width="56" height="56" style={{ borderRadius: '12px', marginBottom: '12px', display: 'inline-block', background: '#fff', padding: '4px', boxSizing: 'border-box' }} />
              <h1 style={{ fontSize: '20px', fontWeight: '700', margin: '0 0 4px' }}>Admin Dashboard</h1>
              <p style={{ color: th.muted, fontSize: '13px', margin: 0 }}>Aksara Bali Converter</p>
            </div>
            <form onSubmit={handleLogin}>
              <input type="email" placeholder="Email admin" value={email} onChange={e => setEmail(e.target.value)} autoFocus required style={{ ...s.input, marginBottom: '10px' }} />
              <div style={{ position: 'relative', marginBottom: '12px' }}>
                <input type={showPassword ? 'text' : 'password'} placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required style={{ ...s.input, paddingRight: '44px', border: `1px solid ${error ? '#ef4444' : '#e0e0d8'}` }} />
                <button type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'} style={{ position: 'absolute', top: '50%', right: '10px', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#888', display: 'flex', alignItems: 'center', padding: '4px' }}>
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {error && <p role="alert" style={{ color: '#ef4444', fontSize: '13px', margin: '0 0 10px' }}>{error}</p>}
              <button type="submit" style={{ ...s.btn(), width: '100%', padding: '12px', fontSize: '15px' }}>Masuk</button>
            </form>
            <p style={{ textAlign: 'center', marginTop: '16px', fontSize: '13px' }}>
              <a href="/" style={{ color: '#888', textDecoration: 'none' }}>← Ke Aplikasi</a>
            </p>
          </div>
        </div>
      </>
    )
  }

  const TABS = [
    { key: 'stats', icon: BarChart3, label: 'Statistik' },
    { key: 'analytics', icon: Activity, label: 'Analytics' },
    { key: 'blog', icon: PenLine, label: 'Blog' },
    { key: 'faq', icon: HelpCircle, label: 'FAQ' },
    { key: 'kamus', icon: Languages, label: 'Usulan Kamus' },
    { key: 'users', icon: Users, label: 'Pengguna' },
    { key: 'email', icon: Mail, label: 'Email' },
    { key: 'api', icon: KeyRound, label: 'API' },
  ]

  return (
    <>
      <Head><title>Admin Dashboard — Aksara Bali</title></Head>
      <div style={{ minHeight: '100vh', background: th.pageBg, color: th.text, fontFamily: 'Inter, system-ui, sans-serif' }}>

        {/* Header */}
        <header style={{ background: th.headerBg, borderBottom: `1px solid ${th.border}`, padding: '0 24px', height: '56px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img src="/icons/android-chrome-192x192.png" alt="Aksara Bali" width="32" height="32" style={{ borderRadius: '8px', background: '#fff', padding: '2px', boxSizing: 'border-box' }} />
            <span style={{ fontWeight: '700', fontSize: '15px' }}>Aksara Bali — Admin</span>
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', color: th.muted }}>{adminEmail}</span>
            <button onClick={toggleDark} aria-label="Mode gelap" style={{ ...s.btnOutline, display: 'inline-flex', alignItems: 'center', padding: '6px 10px' }}>
              {darkMode ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <a href="/" style={{ color: '#0d6efd', fontSize: '13px', textDecoration: 'none' }}>← Ke Aplikasi</a>
            <button onClick={signOut} style={s.btnOutline}>Keluar</button>
          </div>
        </header>

        {/* Tabs */}
        <div style={{ background: th.headerBg, borderBottom: `1px solid ${th.border}`, padding: '0 24px', display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
          {TABS.map(tab => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{
              padding: '14px 18px', background: 'transparent', border: 'none', cursor: 'pointer',
              fontSize: '14px', fontWeight: activeTab === tab.key ? '600' : '400',
              color: activeTab === tab.key ? '#0d6efd' : th.muted,
              borderBottom: activeTab === tab.key ? '2px solid #0d6efd' : '2px solid transparent',
              display: 'inline-flex', alignItems: 'center', gap: '7px',
            }}><tab.icon size={16} /> {tab.label}</button>
          ))}
        </div>

        <main style={{ maxWidth: 1000, margin: '0 auto', padding: '24px 16px' }}>
          {problem && (
            <div role="alert" style={{ position: 'sticky', top: 8, zIndex: 20, display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16, padding: '12px 16px', borderRadius: 8, fontSize: 14, background: 'var(--danger-tint)', color: 'var(--danger)', border: '1px solid var(--danger)' }}>
              <span style={{ flex: 1 }}>{problem}</span>
              <button type="button" onClick={() => setProblem('')} aria-label="Tutup" style={{ background: 'none', border: 0, color: 'inherit', cursor: 'pointer', display: 'flex' }}><X size={16} /></button>
            </div>
          )}

          {/* ── STATS TAB ── */}
          {activeTab === 'stats' && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: '700', margin: 0 }}>Statistik Penggunaan</h2>
                <button onClick={fetchStats} disabled={statsLoading} style={{ ...s.btnOutline, display: 'inline-flex', alignItems: 'center', gap: '6px' }}><RefreshCw size={14} /> {statsLoading ? 'Memuat...' : 'Perbarui'}</button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '14px', marginBottom: '24px' }}>
                {[
                  { label: 'Total Konversi', value: stats?.total ?? '—', icon: Zap, color: '#0d6efd' },
                  { label: 'Sesi Kuis', value: quizStats?.totalSessions ?? '—', icon: Target, color: '#198754' },
                  { label: 'Akurasi Kuis', value: quizStats?.avgAccuracy != null ? `${quizStats.avgAccuracy}%` : '—', icon: BarChart3, color: '#fd7e14' },
                  { label: 'Streak Terbaik', value: quizStats?.bestStreak ?? '—', icon: Flame, color: '#dc3545' },
                  { label: 'Cek Tulisan', value: writingStats?.total ?? '—', icon: PenLine, color: '#6f42c1' },
                  { label: 'Lulus Tulis', value: writingStats?.passed != null ? `${writingStats.passed}/${writingStats.total}` : '—', icon: CheckCircle, color: '#20c997' },
                ].map(card => (
                  <div key={card.label} style={s.card}>
                    <card.icon size={24} color={card.color} style={{ marginBottom: '6px' }} />
                    <div style={{ fontSize: '24px', fontWeight: '700', color: card.color }}>{card.value}</div>
                    <div style={{ fontSize: '12px', color: '#888', marginTop: '2px' }}>{card.label}</div>
                  </div>
                ))}
              </div>
              {quizStats?.recentSessions?.length > 0 && (
                <div style={s.card}>
                  <h3 style={{ fontSize: '15px', fontWeight: '600', margin: '0 0 14px' }}>Sesi Kuis Terbaru</h3>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                      <thead>
                        <tr>{['Skor', 'Total', 'Akurasi', 'Streak', 'Tingkat'].map(h => (
                          <th key={h} style={{ textAlign: 'left', padding: '8px 12px', borderBottom: '1px solid #f0f0f0', color: '#888', fontWeight: '500' }}>{h}</th>
                        ))}</tr>
                      </thead>
                      <tbody>
                        {quizStats.recentSessions.map((s2, i) => (
                          <tr key={i}>
                            <td style={{ padding: '8px 12px', borderBottom: '1px solid #f8f8f8', color: '#0d6efd', fontWeight: '600' }}>{s2.score}</td>
                            <td style={{ padding: '8px 12px', borderBottom: '1px solid #f8f8f8' }}>{s2.total}</td>
                            <td style={{ padding: '8px 12px', borderBottom: '1px solid #f8f8f8' }}><span style={{ color: s2.accuracy >= 80 ? '#22c55e' : s2.accuracy >= 60 ? '#f59e0b' : '#ef4444', fontWeight: '600' }}>{s2.accuracy}%</span></td>
                            <td style={{ padding: '8px 12px', borderBottom: '1px solid #f8f8f8' }}><span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>{s2.max_streak} <Flame size={13} color="#dc3545" /></span></td>
                            <td style={{ padding: '8px 12px', borderBottom: '1px solid #f8f8f8', textTransform: 'capitalize' }}>{s2.difficulty}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

            </>
          )}

          {/* ── ANALYTICS TAB ── */}
          {activeTab === 'analytics' && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: '700', margin: 0 }}>Analytics</h2>
                <button onClick={fetchStats} disabled={statsLoading} style={{ ...s.btnOutline, display: 'inline-flex', alignItems: 'center', gap: '6px' }}><RefreshCw size={14} /> {statsLoading ? 'Memuat...' : 'Perbarui'}</button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '14px', marginBottom: '24px' }}>
                {[
                  { label: 'Kunjungan Halaman', value: eventStats?.pageViews ?? '—', icon: Eye, color: '#0ea5e9' },
                  { label: 'Total Klik', value: eventStats?.clicks ?? '—', icon: MousePointerClick, color: '#f43f5e' },
                  { label: 'Unduhan APK', value: eventStats?.apkDownloads ?? '—', icon: Download, color: '#22c55e' },
                  { label: 'Aktivitas 7 Hari', value: eventStats?.last7d ?? '—', icon: Activity, color: '#8b5cf6' },
                ].map(card => (
                  <div key={card.label} style={s.card}>
                    <card.icon size={24} color={card.color} style={{ marginBottom: '6px' }} />
                    <div style={{ fontSize: '24px', fontWeight: '700', color: card.color }}>{card.value}</div>
                    <div style={{ fontSize: '12px', color: th.muted, marginTop: '2px' }}>{card.label}</div>
                  </div>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                <div style={s.card}>
                  <h3 style={{ fontSize: '15px', fontWeight: '600', margin: '0 0 14px', display: 'flex', alignItems: 'center', gap: '6px' }}><Eye size={15} /> Halaman Populer</h3>
                  {eventStats?.topPages?.length > 0 ? (
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                      <tbody>
                        {eventStats.topPages.map((p, i) => (
                          <tr key={i}>
                            <td style={{ padding: '7px 8px', borderBottom: `1px solid ${th.rowBorder}`, fontFamily: 'monospace', color: th.text }}>{p.name || '/'}</td>
                            <td style={{ padding: '7px 8px', borderBottom: `1px solid ${th.rowBorder}`, textAlign: 'right', fontWeight: '700', color: '#0ea5e9' }}>{p.count}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : <p style={{ fontSize: '13px', color: th.muted, margin: 0 }}>Belum ada data.</p>}
                </div>
                <div style={s.card}>
                  <h3 style={{ fontSize: '15px', fontWeight: '600', margin: '0 0 14px', display: 'flex', alignItems: 'center', gap: '6px' }}><MousePointerClick size={15} /> Klik Terbanyak</h3>
                  {eventStats?.topClicks?.length > 0 ? (
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                      <tbody>
                        {eventStats.topClicks.map((p, i) => (
                          <tr key={i}>
                            <td style={{ padding: '7px 8px', borderBottom: `1px solid ${th.rowBorder}`, color: th.text }}>{p.name}</td>
                            <td style={{ padding: '7px 8px', borderBottom: `1px solid ${th.rowBorder}`, textAlign: 'right', fontWeight: '700', color: '#f43f5e' }}>{p.count}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : <p style={{ fontSize: '13px', color: th.muted, margin: 0 }}>Belum ada data.</p>}
                </div>
              </div>

              {/* Blog stats */}
              <h2 style={{ fontSize: '16px', fontWeight: '700', margin: '24px 0 12px', display: 'flex', alignItems: 'center', gap: '8px' }}><PenLine size={18} /> Statistik Blog</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '14px', marginBottom: '16px' }}>
                {[
                  { label: 'Total Artikel', value: blogPosts.length || '—', color: '#6f42c1' },
                  { label: 'Dipublikasikan', value: blogPosts.filter(p => p.published).length, color: '#198754' },
                  { label: 'Draft', value: blogPosts.filter(p => !p.published).length, color: '#888' },
                ].map(c => (
                  <div key={c.label} style={s.card}>
                    <div style={{ fontSize: '24px', fontWeight: '700', color: c.color }}>{c.value}</div>
                    <div style={{ fontSize: '12px', color: th.muted, marginTop: '2px' }}>{c.label}</div>
                  </div>
                ))}
              </div>
              <div style={s.card}>
                <h3 style={{ fontSize: '15px', fontWeight: '600', margin: '0 0 14px', display: 'flex', alignItems: 'center', gap: '6px' }}><Eye size={15} /> Artikel Terpopuler (kunjungan)</h3>
                {eventStats?.topBlog?.length > 0 ? (
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                    <tbody>
                      {eventStats.topBlog.map((p, i) => {
                        const post = blogPosts.find(b => b.slug === p.name)
                        return (
                          <tr key={i}>
                            <td style={{ padding: '7px 8px', borderBottom: `1px solid ${th.rowBorder}`, color: th.text }}>
                              {post ? post.title : p.name}
                              <span style={{ color: th.muted, fontFamily: 'monospace', marginLeft: '6px', fontSize: '11px' }}>/{p.name}</span>
                            </td>
                            <td style={{ padding: '7px 8px', borderBottom: `1px solid ${th.rowBorder}`, textAlign: 'right', fontWeight: '700', color: '#0ea5e9' }}>{p.count}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                ) : <p style={{ fontSize: '13px', color: th.muted, margin: 0 }}>Belum ada kunjungan artikel.</p>}
              </div>
            </>
          )}

          {/* ── BLOG TAB ── */}
          {activeTab === 'blog' && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: '700', margin: 0 }}>Kelola Blog</h2>
                <button onClick={() => { setBlogForm(EMPTY_POST); setEditingBlog(null); setShowBlogForm(true) }} style={s.btn()}>+ Artikel Baru</button>
              </div>

              {showBlogForm && (
                <div style={{ ...s.card, border: '1px solid #0d6efd40' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '700' }}>{editingBlog ? 'Edit Artikel' : 'Artikel Baru'}</h3>
                    <button onClick={() => { setShowBlogForm(false); setEditingBlog(null) }} style={{ ...s.btnOutline, display: 'inline-flex', alignItems: 'center', gap: '6px' }}><X size={14} /> Tutup</button>
                  </div>
                  <form onSubmit={saveBlog}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                      <div>
                        <label style={s.label}>Judul (ID) *</label>
                        <input style={s.input} value={blogForm.title} onChange={e => setBlogForm(f => ({ ...f, title: e.target.value, slug: f.slug || slugify(e.target.value) }))} required placeholder="Judul artikel dalam Bahasa Indonesia" />
                      </div>
                      <div>
                        <label style={s.label}>Judul (EN)</label>
                        <input style={s.input} value={blogForm.title_en} onChange={e => setBlogForm(f => ({ ...f, title_en: e.target.value }))} placeholder="English title (optional)" />
                      </div>
                    </div>

                    <label style={s.label}>Slug (URL) *</label>
                    <input style={s.input} value={blogForm.slug} onChange={e => setBlogForm(f => ({ ...f, slug: e.target.value }))} required placeholder="url-friendly-slug" />

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                      <div>
                        <label style={s.label}>Kategori</label>
                        <select style={s.input} value={blogForm.category} onChange={e => setBlogForm(f => ({ ...f, category: e.target.value }))}>
                          {BLOG_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </div>
                      <div>
                        <label style={s.label}>Waktu Baca</label>
                        <input style={s.input} value={blogForm.read_time} onChange={e => setBlogForm(f => ({ ...f, read_time: e.target.value }))} placeholder="5 menit" />
                      </div>
                      <div>
                        <label style={s.label}>Status</label>
                        <select style={s.input} value={blogForm.published ? 'true' : 'false'} onChange={e => setBlogForm(f => ({ ...f, published: e.target.value === 'true' }))}>
                          <option value="false">Draft</option>
                          <option value="true">Dipublikasikan</option>
                        </select>
                      </div>
                    </div>

                    <label style={s.label}>Tags (pisah koma)</label>
                    <input style={s.input} value={blogForm.tags} onChange={e => setBlogForm(f => ({ ...f, tags: e.target.value }))} placeholder="aksara bali, budaya, sejarah" />

                    <label style={s.label}>Foto Artikel (Unsplash)</label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input style={{ ...s.input, flex: 1 }} value={blogForm.image_url} onChange={e => setBlogForm(f => ({ ...f, image_url: e.target.value }))} placeholder="Pilih foto di bawah atau paste URL..." />
                      <button type="button" onClick={openPicker} style={{ ...s.btn('#198754'), whiteSpace: 'nowrap', padding: '10px 14px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <ImageIcon size={15} /> Cari Foto Bali
                      </button>
                    </div>

                    {/* Attribution (auto-filled by the picker; editable for posts that used a raw URL) */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginTop: '8px' }}>
                      <div>
                        <label style={s.label}>Fotografer</label>
                        <input style={s.input} value={blogForm.image_credit} onChange={e => setBlogForm(f => ({ ...f, image_credit: e.target.value }))} placeholder="Nama fotografer" />
                      </div>
                      <div>
                        <label style={s.label}>Profil fotografer (URL)</label>
                        <input style={s.input} value={blogForm.image_credit_url} onChange={e => setBlogForm(f => ({ ...f, image_credit_url: e.target.value }))} placeholder="https://unsplash.com/@user" />
                      </div>
                      <div>
                        <label style={s.label}>Link foto Unsplash (URL)</label>
                        <input style={s.input} value={blogForm.image_source_url} onChange={e => setBlogForm(f => ({ ...f, image_source_url: e.target.value }))} placeholder="https://unsplash.com/photos/..." />
                      </div>
                    </div>

                    {blogForm.image_url && (
                      <div>
                        <img src={blogForm.image_url} alt="preview" style={{ width: '100%', height: '180px', objectFit: 'cover', borderRadius: '10px', marginTop: '8px' }} onError={e => e.target.style.display = 'none'} />
                        {blogForm.image_credit && (
                          <p style={{ fontSize: '11px', color: th.muted, margin: '4px 0 0' }}>
                            Photo by{' '}
                            <a href={blogForm.image_credit_url || '#'} target="_blank" rel="noopener noreferrer" style={{ color: '#0d6efd' }}>{blogForm.image_credit}</a>
                            {' '}on{' '}
                            <a href={blogForm.image_source_url || 'https://unsplash.com/?utm_source=aksara_bali&utm_medium=referral'} target="_blank" rel="noopener noreferrer" style={{ color: '#0d6efd' }}>Unsplash</a>
                          </p>
                        )}
                      </div>
                    )}

                    {/* Unsplash Picker Modal */}
                    {showPicker && (
                      <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
                        <div style={{ background: '#fff', borderRadius: '16px', width: '100%', maxWidth: '760px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                          <div style={{ padding: '16px 20px', borderBottom: '1px solid #e0e0d8', display: 'flex', gap: '10px', alignItems: 'center' }}>
                            <span style={{ fontWeight: '700', fontSize: '15px', flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: '6px' }}><ImageIcon size={16} /> Foto Bali</span>
                            <input
                              style={{ ...s.input, flex: 1 }}
                              placeholder="Cari: temple, rice terrace, lontar, ceremony..."
                              value={pickerQuery}
                              onChange={e => setPickerQuery(e.target.value)}
                              onKeyDown={e => { if (e.key === 'Enter') { pickerPage.current = 1; searchUnsplash(e.target.value, 1) } }}
                            />
                            <button type="button" onClick={() => { pickerPage.current = 1; searchUnsplash(pickerQuery, 1) }} style={s.btn()}>Cari</button>
                            <button type="button" onClick={() => setShowPicker(false)} style={{ ...s.btnOutline, flexShrink: 0, display: 'inline-flex', alignItems: 'center' }}><X size={15} /></button>
                          </div>
                          <div style={{ overflowY: 'auto', padding: '16px' }}>
                            {pickerLoading && pickerPhotos.length === 0 ? (
                              <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>Memuat foto Bali...</div>
                            ) : pickerPhotos.length === 0 ? (
                              <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>
                                <p role={pickerError ? 'alert' : undefined}>{pickerError || 'Tidak ada foto yang cocok. Coba kata lain.'}</p>
                              </div>
                            ) : (
                              <>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '10px' }}>
                                  {pickerPhotos.map(photo => (
                                    <div key={photo.id} onClick={() => selectPhoto(photo)} style={{ cursor: 'pointer', borderRadius: '10px', overflow: 'hidden', aspectRatio: '16/10', position: 'relative', border: '2px solid transparent', transition: 'all 0.15s' }}
                                      onMouseEnter={e => { e.currentTarget.style.border = '2px solid #0d6efd'; e.currentTarget.style.transform = 'scale(1.02)' }}
                                      onMouseLeave={e => { e.currentTarget.style.border = '2px solid transparent'; e.currentTarget.style.transform = 'scale(1)' }}
                                    >
                                      <img src={photo.thumb} alt={photo.alt} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                                      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'linear-gradient(transparent, rgba(0,0,0,0.5))', padding: '16px 6px 4px', fontSize: '10px', color: '#fff' }}>
                                        {photo.author}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                                <div style={{ textAlign: 'center', marginTop: '16px' }}>
                                  <button type="button" onClick={loadMorePhotos} disabled={pickerLoading} style={s.btnOutline}>
                                    {pickerLoading ? 'Memuat...' : 'Muat lebih banyak'}
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    <label style={s.label}>Ringkasan (ID)</label>
                    <textarea style={{ ...s.textarea, height: '70px' }} value={blogForm.excerpt} onChange={e => setBlogForm(f => ({ ...f, excerpt: e.target.value }))} placeholder="Deskripsi singkat artikel..." />

                    <label style={s.label}>Ringkasan (EN)</label>
                    <textarea style={{ ...s.textarea, height: '70px' }} value={blogForm.excerpt_en} onChange={e => setBlogForm(f => ({ ...f, excerpt_en: e.target.value }))} placeholder="Short description in English..." />

                    <label style={s.label}>Konten (Markdown — ID) *</label>
                    <textarea style={{ ...s.textarea, height: '280px' }} value={blogForm.content} onChange={e => setBlogForm(f => ({ ...f, content: e.target.value }))} required placeholder="## Judul Bagian&#10;&#10;Isi artikel dalam Markdown...&#10;&#10;- Poin 1&#10;- Poin 2" />

                    <label style={s.label}>Konten (Markdown — EN)</label>
                    <textarea style={{ ...s.textarea, height: '160px' }} value={blogForm.content_en} onChange={e => setBlogForm(f => ({ ...f, content_en: e.target.value }))} placeholder="## Section Title&#10;&#10;Article content in English Markdown..." />

                    <div style={{ marginTop: '16px', display: 'flex', gap: '10px' }}>
                      <button type="submit" disabled={blogSaving} style={s.btn()}>{blogSaving ? 'Menyimpan...' : editingBlog ? 'Simpan Perubahan' : 'Buat Artikel'}</button>
                      <button type="button" onClick={() => { setShowBlogForm(false); setEditingBlog(null) }} style={s.btnOutline}>Batal</button>
                    </div>
                  </form>
                </div>
              )}

              {blogLoading ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>Memuat...</div>
              ) : blogPosts.length === 0 ? (
                <div style={{ ...s.card, textAlign: 'center', padding: '48px 20px', color: '#888' }}>
                  <PenLine size={36} style={{ marginBottom: '10px', opacity: 0.6 }} />
                  <p style={{ margin: 0 }}>Belum ada artikel. Klik <b>+ Artikel Baru</b> untuk mulai menulis.</p>
                </div>
              ) : (
                <div>
                  {blogPosts.map(post => (
                    <div key={post.id} style={{ ...s.card, display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
                      {post.image_url && (
                        <img src={post.image_url} alt={post.title} style={{ width: '80px', height: '60px', objectFit: 'cover', borderRadius: '8px', flexShrink: 0 }} />
                      )}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', gap: '6px', marginBottom: '4px', flexWrap: 'wrap', alignItems: 'center' }}>
                          <span style={s.badge(post.published ? '#198754' : '#888')}>{post.published ? 'Dipublikasikan' : 'Draft'}</span>
                          <span style={s.badge('#0d6efd')}>{post.category}</span>
                          {post.updated_at && (Date.now() - new Date(post.updated_at)) < 86400000 && (
                            <span style={{ ...s.badge('#fd7e14'), display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Clock size={11} /> Baru Diupdate</span>
                          )}
                        </div>
                        <div style={{ fontWeight: '600', fontSize: '14px', marginBottom: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{post.title}</div>
                        <div style={{ fontSize: '12px', color: '#888' }}>/{post.slug} · {post.read_time} · {post.updated_at ? new Date(post.updated_at).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}</div>
                      </div>
                      <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                        <button onClick={() => toggleBlogPublish(post)} style={{ ...s.btnOutline, fontSize: '12px' }}>{post.published ? 'Sembunyikan' : 'Publikasikan'}</button>
                        <a href={`/blog/${post.slug}`} target="_blank" rel="noreferrer" style={{ ...s.btn('#198754'), padding: '6px 12px', textDecoration: 'none' }}>Lihat</a>
                        <button onClick={() => editBlog(post)} style={{ ...s.btn('#fd7e14'), padding: '6px 12px' }}>Edit</button>
                        <button onClick={() => deleteBlog(post.id, post.title)} style={{ ...s.btn('#dc3545'), padding: '6px 12px' }}>Hapus</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* ── FAQ TAB ── */}
          {activeTab === 'faq' && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: '700', margin: 0 }}>Kelola FAQ</h2>
                <button onClick={() => { setFaqForm(EMPTY_FAQ); setEditingFaq(null); setShowFaqForm(true) }} style={s.btn()}>+ Pertanyaan Baru</button>
              </div>

              {showFaqForm && (
                <div style={{ ...s.card, border: '1px solid #0d6efd40', marginBottom: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '700' }}>{editingFaq ? 'Edit FAQ' : 'FAQ Baru'}</h3>
                    <button onClick={() => { setShowFaqForm(false); setEditingFaq(null) }} style={{ ...s.btnOutline, display: 'inline-flex', alignItems: 'center', gap: '6px' }}><X size={14} /> Tutup</button>
                  </div>
                  <form onSubmit={saveFaq}>
                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px' }}>
                      <div>
                        <label style={s.label}>Kategori</label>
                        <select style={s.input} value={faqForm.category} onChange={e => setFaqForm(f => ({ ...f, category: e.target.value }))}>
                          {FAQ_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </div>
                      <div>
                        <label style={s.label}>Urutan</label>
                        <input type="number" style={s.input} value={faqForm.sort_order} onChange={e => setFaqForm(f => ({ ...f, sort_order: parseInt(e.target.value) || 0 }))} />
                      </div>
                    </div>
                    <label style={s.label}>Pertanyaan *</label>
                    <input style={s.input} value={faqForm.question} onChange={e => setFaqForm(f => ({ ...f, question: e.target.value }))} required placeholder="Apa itu aksara Bali?" />
                    <label style={s.label}>Jawaban *</label>
                    <textarea style={{ ...s.textarea, height: '120px' }} value={faqForm.answer} onChange={e => setFaqForm(f => ({ ...f, answer: e.target.value }))} required placeholder="Jawaban lengkap..." />
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginTop: '12px' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', cursor: 'pointer' }}>
                        <input type="checkbox" checked={faqForm.published} onChange={e => setFaqForm(f => ({ ...f, published: e.target.checked }))} />
                        Tampilkan di FAQ
                      </label>
                    </div>
                    <div style={{ marginTop: '14px', display: 'flex', gap: '10px' }}>
                      <button type="submit" disabled={faqSaving} style={s.btn()}>{faqSaving ? 'Menyimpan...' : editingFaq ? 'Simpan' : 'Tambah FAQ'}</button>
                      <button type="button" onClick={() => { setShowFaqForm(false); setEditingFaq(null) }} style={s.btnOutline}>Batal</button>
                    </div>
                  </form>
                </div>
              )}

              {faqLoading ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>Memuat...</div>
              ) : faqItems.length === 0 ? (
                <div style={{ ...s.card, textAlign: 'center', padding: '48px 20px', color: '#888' }}>
                  <HelpCircle size={36} style={{ marginBottom: '10px', opacity: 0.6 }} />
                  <p style={{ margin: 0 }}>Belum ada FAQ dari database. Klik <b>+ Pertanyaan Baru</b> untuk menambah.</p>
                  <p style={{ fontSize: '13px', margin: '8px 0 0', color: '#aaa' }}>FAQ statis dari halaman /faq tetap tampil.</p>
                </div>
              ) : (
                <div>
                  {faqItems.map(item => (
                    <div key={item.id} style={{ ...s.card, display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', gap: '6px', marginBottom: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                          <span style={s.badge(item.published ? '#198754' : '#888')}>{item.published ? 'Ditampilkan' : 'Disembunyikan'}</span>
                          <span style={s.badge('#6f42c1')}>{item.category}</span>
                          <span style={{ fontSize: '11px', color: '#aaa' }}>urutan #{item.sort_order}</span>
                        </div>
                        <div style={{ fontWeight: '600', fontSize: '14px', marginBottom: '4px' }}>{item.question}</div>
                        <div style={{ fontSize: '13px', color: '#666', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{item.answer}</div>
                      </div>
                      <div style={{ display: 'flex', gap: '6px', flexShrink: 0, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        <button onClick={() => saveFaqToggle(item)} style={{ ...s.btnOutline, fontSize: '12px' }}>{item.published ? 'Sembunyikan' : 'Tampilkan'}</button>
                        <a href="/faq" target="_blank" rel="noreferrer" style={{ ...s.btn('#198754'), padding: '6px 12px', textDecoration: 'none' }}>Lihat</a>
                        <button onClick={() => editFaq(item)} style={{ ...s.btn('#fd7e14'), padding: '6px 12px' }}>Edit</button>
                        <button onClick={() => deleteFaq(item.id, item.question)} style={{ ...s.btn('#dc3545'), padding: '6px 12px' }}>Hapus</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* ── DICTIONARY SUGGESTIONS TAB ── */}
          {activeTab === 'kamus' && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: '700', margin: 0 }}>
                  Usulan Kamus {suggestions.length ? `(${suggestions.filter(x => x.status === 'pending').length} menunggu)` : ''}
                </h2>
                <button onClick={fetchSuggestions} disabled={sugLoading} style={{ ...s.btnOutline, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <RefreshCw size={14} /> {sugLoading ? 'Memuat...' : 'Perbarui'}
                </button>
              </div>

              <p style={{ fontSize: '13px', color: th.muted, margin: '0 0 16px' }}>
                Usulan kata dari pembaca lewat halaman <a href="/translate" style={{ color: '#0d6efd' }}>/translate</a>.
                Usulan dan suntingan yang diterima langsung tampil di kamus; batalkan untuk menariknya kembali.
                Pengelola bisa meninjau antrean yang sama di <a href="/contribute" style={{ color: '#0d6efd' }}>/contribute</a>.
              </p>

              {!sugLoading && suggestions.length === 0 && (
                <div style={s.card}>Belum ada usulan masuk.</div>
              )}

              <div style={{ display: 'grid', gap: '12px' }}>
                {suggestions.map(item => (
                  <div key={item.id} style={{ ...s.card, opacity: item.status === 'pending' ? 1 : 0.65 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '8px' }}>
                      <span style={{
                        fontSize: '11px', padding: '2px 8px', borderRadius: '8px', fontWeight: 600,
                        background: item.kind === 'flag' ? '#dc354520' : '#0d6efd20',
                        color: item.kind === 'flag' ? '#dc3545' : '#0d6efd',
                      }}>{{ flag: 'laporan', edit: 'suntingan', quiz: `kata kuis · ${item.category}, ${item.difficulty}` }[item.kind] || 'usulan'}</span>
                      <strong style={{ fontSize: '15px' }}>{item.indonesian}</strong>
                      <span style={{
                        fontSize: '11px', padding: '2px 8px', borderRadius: '8px', fontWeight: 600,
                        background: item.status === 'accepted' ? '#19875420' : item.status === 'rejected' ? '#dc354520' : '#fd7e1420',
                        color: item.status === 'accepted' ? '#198754' : item.status === 'rejected' ? '#dc3545' : '#fd7e14',
                      }}>{item.status}</span>
                      <span style={{ fontSize: '12px', color: th.muted, marginLeft: 'auto' }}>
                        {(item.created_at || '').split('T')[0]}{item.contributor ? ` · ${item.contributor}` : ''}
                      </span>
                    </div>

                    <div style={{ fontSize: '13px', color: th.muted, display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
                      {[['andap', item.andap], ['alus singgih', item.singgih], ['alus sor', item.sor], ['mider', item.mider]]
                        .filter(([, v]) => v)
                        .map(([label, v]) => <span key={label}><em>{label}:</em> <strong style={{ color: th.text }}>{v}</strong></span>)}
                    </div>

                    {item.reported_entry && (
                      <p style={{ fontSize: '13px', color: th.muted, margin: '8px 0 0' }}>
                        Entri semula: <strong style={{ color: th.text }}>{item.reported_entry}</strong>
                      </p>
                    )}
                    {item.note && <p style={{ fontSize: '13px', color: th.muted, margin: '8px 0 0' }}>{item.note}</p>}

                    {item.status === 'pending' && (
                      <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                        <button onClick={() => setSuggestionStatus(item.id, 'accepted')} style={{ ...s.btnOutline, color: '#198754', borderColor: '#198754' }}>Terima</button>
                        <button onClick={() => setSuggestionStatus(item.id, 'rejected')} style={{ ...s.btnOutline, color: '#dc3545', borderColor: '#dc3545' }}>Tolak</button>
                      </div>
                    )}
                    {item.status !== 'pending' && (
                      <button onClick={() => setSuggestionStatus(item.id, 'pending')} style={{ ...s.btnOutline, marginTop: '12px' }}>Batalkan keputusan</button>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          {/* ── USERS TAB ── */}
          {activeTab === 'users' && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: '700', margin: 0 }}>Pengguna Terdaftar</h2>
                <button onClick={fetchUsers} disabled={usersLoading} style={{ ...s.btnOutline, display: 'inline-flex', alignItems: 'center', gap: '6px' }}><RefreshCw size={14} /> {usersLoading ? 'Memuat...' : 'Perbarui'}</button>
              </div>
              {usersLoading ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>Memuat data pengguna...</div>
              ) : (
                <div style={s.card}>
                  <div style={{ marginBottom: '12px', fontSize: '13px', color: '#666' }}>Total: <strong>{users.filter(u => u.email !== adminEmail).length}</strong> pengguna</div>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                      <thead>
                        <tr>{['Email', 'Status', 'Peran', 'Konversi', 'Kuis', 'Tulis', 'Bergabung', 'Login Terakhir', 'Aksi'].map(h => (
                          <th key={h} style={{ textAlign: 'left', padding: '8px 12px', borderBottom: '2px solid #f0f0f0', color: '#555', fontWeight: '600', whiteSpace: 'nowrap' }}>{h}</th>
                        ))}</tr>
                      </thead>
                      <tbody>
                        {users.filter(u => u.email !== adminEmail).map(u => (
                          <tr key={u.id}>
                            <td style={{ padding: '10px 12px', borderBottom: '1px solid #f8f8f8' }}>
                              {u.email}
                            </td>
                            <td style={{ padding: '10px 12px', borderBottom: '1px solid #f8f8f8' }}>
                              <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '8px', fontWeight: '600', background: u.email_confirmed_at ? '#19875420' : '#88888820', color: u.email_confirmed_at ? '#198754' : '#888' }}>
                                {u.email_confirmed_at ? 'Terverifikasi' : 'Belum verifikasi'}
                              </span>
                            </td>
                            <td style={{ padding: '10px 12px', borderBottom: '1px solid #f8f8f8', minWidth: '180px' }}>
                              <div style={{ fontWeight: 600 }}>{u.role === 'maintainer' ? 'Pengelola' : 'Pendukung'}{u.display_name ? ` · ${u.display_name}` : ''}</div>
                              {u.maintainer_applied_at && <div style={{ color: th.muted, margin: '4px 0' }}>Melamar jadi pengelola{u.maintainer_reason ? `: ${u.maintainer_reason}` : ''}</div>}
                              <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
                                {u.role === 'maintainer'
                                  ? <button onClick={() => setUserRole(u.id, 'supporter')} style={{ ...s.btnOutline, padding: '4px 10px', fontSize: '12px' }}>Cabut peran</button>
                                  : <button onClick={() => setUserRole(u.id, 'maintainer')} style={{ ...s.btnOutline, padding: '4px 10px', fontSize: '12px' }}>Jadikan pengelola</button>}
                                {u.maintainer_applied_at && <button onClick={() => setUserRole(u.id, 'supporter')} style={{ ...s.btnOutline, padding: '4px 10px', fontSize: '12px' }}>Tolak lamaran</button>}
                              </div>
                            </td>
                            <td style={{ padding: '10px 12px', borderBottom: '1px solid #f8f8f8', color: '#0d6efd', fontWeight: '600' }}>{u.conversions ?? 0}</td>
                            <td style={{ padding: '10px 12px', borderBottom: '1px solid #f8f8f8', color: '#198754', fontWeight: '600' }}>{u.quizzes ?? 0}</td>
                            <td style={{ padding: '10px 12px', borderBottom: '1px solid #f8f8f8', color: '#6f42c1', fontWeight: '600' }}>{u.writings ?? 0}</td>
                            <td style={{ padding: '10px 12px', borderBottom: '1px solid #f8f8f8', color: '#666', whiteSpace: 'nowrap' }}>
                              {u.created_at ? new Date(u.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                            </td>
                            <td style={{ padding: '10px 12px', borderBottom: '1px solid #f8f8f8', color: '#666', whiteSpace: 'nowrap' }}>
                              {u.last_sign_in_at ? new Date(u.last_sign_in_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Belum pernah'}
                            </td>
                            <td style={{ padding: '10px 12px', borderBottom: '1px solid #f8f8f8' }}>
                              <button onClick={() => deleteUser(u.id, u.email)} style={{ ...s.btn('#dc3545'), padding: '4px 10px', fontSize: '12px' }}>Hapus Akun</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}

          {activeTab === 'api' && <ApiKeys locale="id" />}

          {activeTab === 'email' && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: '700', margin: 0 }}>Email Terkumpul</h2>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button onClick={copyLeadEmails} disabled={leadsLoading || leads.length === 0} style={{ ...s.btnOutline, display: 'inline-flex', alignItems: 'center', gap: '6px' }}><ClipboardList size={14} /> {leadsCopied ? 'Tersalin!' : 'Salin semua email'}</button>
                  <button onClick={exportLeadsCsv} disabled={leadsLoading || leads.length === 0} style={{ ...s.btnOutline, display: 'inline-flex', alignItems: 'center', gap: '6px' }}><Download size={14} /> Ekspor CSV</button>
                  <button onClick={fetchLeads} disabled={leadsLoading} style={{ ...s.btnOutline, display: 'inline-flex', alignItems: 'center', gap: '6px' }}><RefreshCw size={14} /> {leadsLoading ? 'Memuat...' : 'Perbarui'}</button>
                </div>
              </div>
              {leadsLoading ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>Memuat email...</div>
              ) : (
                <div style={s.card}>
                  <div style={{ marginBottom: '12px', fontSize: '13px', color: '#666' }}>
                    <strong>{uniqueLeads().length}</strong> email unik dari <strong>{leads.length}</strong> pengisian
                  </div>
                  {leads.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '30px', color: '#888', fontSize: '14px' }}>Belum ada email masuk.</div>
                  ) : (
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                        <thead>
                          <tr>{['Email', 'Sumber', 'Bahasa', 'Halaman', 'Waktu'].map(h => (
                            <th key={h} style={{ textAlign: 'left', padding: '8px 12px', borderBottom: '2px solid #f0f0f0', color: '#555', fontWeight: '600', whiteSpace: 'nowrap' }}>{h}</th>
                          ))}</tr>
                        </thead>
                        <tbody>
                          {uniqueLeads().map(l => (
                            <tr key={l.id}>
                              <td style={{ padding: '10px 12px', borderBottom: '1px solid #f8f8f8', fontWeight: '600' }}>{l.email}</td>
                              <td style={{ padding: '10px 12px', borderBottom: '1px solid #f8f8f8', color: '#0d6efd' }}>{l.source || '—'}</td>
                              <td style={{ padding: '10px 12px', borderBottom: '1px solid #f8f8f8', color: '#666' }}>{l.locale || '—'}</td>
                              <td style={{ padding: '10px 12px', borderBottom: '1px solid #f8f8f8', color: '#666' }}>{l.path || '—'}</td>
                              <td style={{ padding: '10px 12px', borderBottom: '1px solid #f8f8f8', color: '#666', whiteSpace: 'nowrap' }}>
                                {l.created_at ? new Date(l.created_at).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

        </main>

        {/* Delete Confirmation Modal */}
        {deleteModal && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
            <div style={{ background: '#fff', borderRadius: '16px', padding: '28px', maxWidth: '400px', width: '100%', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
              <div style={{ textAlign: 'center', marginBottom: '12px' }}><Trash2 size={36} color="#dc3545" /></div>
              <h3 style={{ margin: '0 0 8px', fontSize: '16px', fontWeight: '700', textAlign: 'center' }}>Konfirmasi Hapus</h3>
              <p style={{ margin: '0 0 24px', color: '#555', fontSize: '14px', textAlign: 'center', lineHeight: 1.5 }}>{deleteModal.label}</p>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  onClick={() => setDeleteModal(null)}
                  style={{ flex: 1, padding: '10px', borderRadius: '10px', border: '1px solid #ddd', background: '#f8f8f8', cursor: 'pointer', fontSize: '14px', fontWeight: '500' }}
                >
                  Batal
                </button>
                <button
                  onClick={async () => { await deleteModal.onConfirm(); setDeleteModal(null) }}
                  style={{ flex: 1, padding: '10px', borderRadius: '10px', border: 'none', background: '#dc3545', color: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: '600' }}
                >
                  Ya, Hapus
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </>
  )
}
