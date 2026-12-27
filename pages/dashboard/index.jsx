import Head from 'next/head'
import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/router'
import { ArrowRight, BarChart3, TrendingUp, UserRound } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { apiFetch } from '../../utils/api'
import { responseError } from '../../utils/errors'
import { convertLatinToBalinese } from '../../utils/balineseConverter'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import PageTour from '../../components/PageTour'
import ActivityChart from '../../components/ActivityChart'
import ApiKeys, { SkillCard } from '../../components/ApiKeys'
import ContributorCard from '../../components/ContributorCard'

const DASHBOARD_TOUR = [
  { title: { id: 'Dashboard kamu', en: 'Your dashboard' },
    desc: { id: 'Semua progres belajarmu terkumpul di sini.', en: 'All your learning progress lives here.' } },
  { element: '[data-tour="dash-next"]',
    title: { id: 'Langkah berikutnya', en: 'Next step' },
    desc: { id: 'Saran latihan, dipilih dari hasil latihanmu.', en: 'What to practise next, based on your results.' } },
  { element: '[data-tour="dash-stats"]',
    title: { id: 'Progres belajar', en: 'Learning progress' },
    desc: { id: 'Diperbarui otomatis setiap kali kamu berlatih saat masuk.', en: 'Updates whenever you practise while signed in.' } },
]

const T = {
  id: {
    hello: 'Halo', joined: 'Bergabung', admin: 'Admin', maintainer: 'Pengelola', openAdmin: 'Buka halaman admin', out: 'Keluar', loading: 'Memuat...',
    progress: 'Progres Anda', days: 'hari berturut-turut', sessions: 'sesi kuis', accuracy: 'akurasi kuis', best: 'jawaban benar beruntun', writing: 'latihan tulis', score: 'skor tulis', conversions: 'konversi',
    retry: 'Tulis ulang kata ini', recent: 'Kuis terakhir', difficulty: { easy: 'Mudah', medium: 'Sedang', hard: 'Sulit', all: 'Semua tingkat' },
    account: 'Akun', remove: 'Hapus akun', removeNote: 'Akun, kunci API, dan nama Anda dihapus permanen. Usulan kata yang sudah diterima tetap ada tanpa nama.',
    confirm: 'Hapus akun Anda secara permanen? Tindakan ini tidak dapat dibatalkan.', notRemoved: 'Akun Anda belum terhapus.',
    first: ['Mulai dari kuis pertama', 'Sepuluh menit cukup untuk mengenal aksara dasar.', 'Mulai kuis', '/practice/'],
    write: ['Coba menulis aksara', 'Kuis sudah jalan. Menulis membuat bentuknya lebih cepat diingat.', 'Latihan menulis', '/practice/'],
    again: (n) => ['Ulangi kata yang belum lulus', `Ada ${n} kata yang perlu ditulis ulang.`, 'Latihan menulis', '/practice/'],
    keep: ['Lanjutkan latihan hari ini', 'Anda belum berlatih hari ini.', 'Buka latihan', '/practice/'],
    done: ['Latihan hari ini selesai', 'Sambil jalan, bantu kamus dengan satu kata baru.', 'Usulkan kata', '/translate/'],
  },
  en: {
    hello: 'Hello', joined: 'Joined', admin: 'Admin', maintainer: 'Maintainer', openAdmin: 'Open the admin page', out: 'Sign out', loading: 'Loading...',
    progress: 'Your progress', days: 'days in a row', sessions: 'quiz sessions', accuracy: 'quiz accuracy', best: 'best answer streak', writing: 'writing checks', score: 'writing score', conversions: 'conversions',
    retry: 'Write these again', recent: 'Recent quizzes', difficulty: { easy: 'Easy', medium: 'Medium', hard: 'Hard', all: 'All levels' },
    account: 'Account', remove: 'Delete account', removeNote: 'Your account, API keys and name are deleted for good. Accepted word suggestions stay, without your name.',
    confirm: 'Permanently delete your account? This cannot be undone.', notRemoved: 'Your account was not deleted.',
    first: ['Start with your first quiz', 'Ten minutes is enough to meet the basic letters.', 'Start a quiz', '/practice/'],
    write: ['Try writing the script', 'You have the quiz going. Writing makes the shapes stick.', 'Practise writing', '/practice/'],
    again: (n) => ['Retry the words you missed', n === 1 ? 'One word needs another try.' : `${n} words need another try.`, 'Practise writing', '/practice/'],
    keep: ['Keep going today', 'You have not practised yet today.', 'Open practice', '/practice/'],
    done: ['Today’s practice is done', 'While you are here, help the dictionary with a new word.', 'Suggest a word', '/translate/'],
  },
}

function nextStep(p, t) {
  if (!p.quiz.sessions) return t.first
  if (!p.writing.checks) return t.write
  if (p.retry.length) return t.again(p.retry.length)
  const today = p.days[p.days.length - 1]
  return today.quiz + today.writing ? t.done : t.keep
}

export default function UserDashboard({ locale, setLocale }) {
  const router = useRouter()
  const { user, loading, signOut, isAdmin } = useAuth()
  const [darkMode, setDarkMode] = useState(false)
  const [progress, setProgress] = useState(null)
  const [problem, setProblem] = useState('')
  const lang = locale === 'en' ? 'en' : 'id'
  const t = T[lang]

  useEffect(() => { setDarkMode(localStorage.getItem('aksara-dark-mode') === 'true') }, [])
  useEffect(() => { if (!loading && !user) router.push('/auth/login') }, [user, loading, router])

  const signedIn = !!user
  const load = useCallback(async () => {
    if (!signedIn) return
    const res = await apiFetch(`/api/progress?tz=${-new Date().getTimezoneOffset()}`).catch(() => null)
    if (res?.ok) setProgress(await res.json())
    setProblem(res?.ok ? '' : await responseError(res, lang))
  }, [signedIn, lang])

  // On mount, and whenever the tab comes back into view.
  useEffect(() => {
    load()
    const onVisible = () => { if (document.visibilityState === 'visible') load() }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [load])

  const removeAccount = async () => {
    if (!window.confirm(t.confirm)) return
    const res = await apiFetch('/api/delete-account', { method: 'DELETE' }).catch(() => null)
    if (res?.ok) { await signOut(); router.push('/') }
    else setProblem(`${t.notRemoved} ${await responseError(res, lang)}`)
  }

  if (loading || !user) return <div className="dash-loading">{t.loading}</div>

  const p = progress
  const step = p && nextStep(p, t)
  const percent = (v) => (v === null ? '–' : `${v}%`)
  const role = isAdmin ? t.admin : user.maintainer ? t.maintainer : null
  const joined = user.createdAt && new Date(user.createdAt).toLocaleDateString(lang, { year: 'numeric', month: 'long', day: 'numeric' })

  return (
    <>
      <Head>
        <title>Dashboard | Aksara Bali</title>
        <meta name="robots" content="noindex" />
      </Head>
      <div style={{ minHeight: '100vh', background: 'var(--ground)', color: 'var(--ink)', fontFamily: 'var(--font-sans)' }}>
        <Navbar
          darkMode={darkMode}
          onToggleDarkMode={() => { const n = !darkMode; setDarkMode(n); localStorage.setItem('aksara-dark-mode', n) }}
          locale={locale || 'id'}
          onToggleLocale={() => setLocale && setLocale(locale === 'id' ? 'en' : 'id')}
        />
        <main className="dash">
          <header className="dash-head">
            <div>
              <h1 className="page-title">{user.displayName ? `${t.hello}, ${user.displayName}` : t.hello}</h1>
              <p className="dash-note">{[user.email, role, joined && `${t.joined} ${joined}`].filter(Boolean).join(' · ')}</p>
            </div>
            <div className="dash-head__actions">
              {isAdmin && <a href="/admin/" className="dash-button"><BarChart3 size={16} /> {t.openAdmin}</a>}
              <button type="button" className="dash-button is-quiet" onClick={async () => { await signOut(); router.push('/') }}>{t.out}</button>
            </div>
          </header>

          {problem && <p role="alert" className="dash-problem">{problem}</p>}

          {step && (
            <a href={step[3]} className="dash-next" data-tour="dash-next">
              <span><strong>{step[0]}</strong>{step[1]}</span>
              <span className="dash-next__go">{step[2]} <ArrowRight size={18} /></span>
            </a>
          )}

          <section className="dash-card" data-tour="dash-stats" aria-busy={!p}>
            <h2 className="dash-card__title"><TrendingUp size={18} /> {t.progress}</h2>
            {!p ? !problem && <p className="dash-note">{t.loading}</p> : (
              <>
                <dl className="dash-stats">
                  {[
                    [p.dayStreak, t.days], [p.quiz.sessions, t.sessions], [percent(p.quiz.accuracy), t.accuracy], [p.quiz.bestStreak ?? '–', t.best],
                    [p.writing.checks, t.writing], [percent(p.writing.score), t.score], [p.conversions, t.conversions],
                  ].map(([value, label]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
                </dl>
                <ActivityChart days={p.days} locale={lang} />
                {(p.retry.length > 0 || p.quizzes.length > 0) && (
                  <div className="dash-columns">
                    {p.retry.length > 0 && (
                      <div>
                        <h3>{t.retry}</h3>
                        <ul className="dash-list">
                          {p.retry.map(r => <li key={r.word}><span>{r.word} <span lang="ban-Bali" className="dash-script">{convertLatinToBalinese(r.word)}</span></span><span>{r.score}%</span></li>)}
                        </ul>
                      </div>
                    )}
                    {p.quizzes.length > 0 && (
                      <div>
                        <h3>{t.recent}</h3>
                        <ul className="dash-list">
                          {p.quizzes.map(q => <li key={q.created_at}><span>{new Date(q.created_at).toLocaleDateString(lang, { day: 'numeric', month: 'short' })}<small>{t.difficulty[q.difficulty] || q.difficulty}</small></span><span>{q.score}/{q.total}</span></li>)}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </section>

          <ContributorCard locale={locale} />
          <SkillCard locale={locale} />
          <ApiKeys locale={locale} />

          <section className="dash-card">
            <h2 className="dash-card__title"><UserRound size={18} /> {t.account}</h2>
            <p className="dash-note">{t.removeNote}</p>
            <button type="button" className="dash-button is-danger" onClick={removeAccount}>{t.remove}</button>
          </section>
        </main>
        <PageTour pageKey="dashboard" locale={locale} steps={DASHBOARD_TOUR} />
        <Footer darkMode={darkMode} locale={locale || 'id'} />
      </div>
    </>
  )
}
