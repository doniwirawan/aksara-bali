import Head from 'next/head'
import { useEffect, useState } from 'react'
import { KeyRound } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import ApiKeys, { SkillCard } from '../components/ApiKeys'

const URL = 'https://aksarabali.org/ai/'
const T = {
  id: {
    title: 'Aksara Bali untuk asisten AI', lede: 'Asisten AI sering salah menulis aksara Bali. Dengan skill atau MCP dari sini, ia memakai konverter dan kamus kami.',
    ask: 'Contoh permintaan', examples: ['Tulis nama "Wayan Sudarma" dalam aksara Bali.', 'Apa bahasa Bali halus dari "makan", untuk orang yang dihormati?', 'Buatkan sepuluh soal latihan membaca aksara Bali tingkat mudah.'],
    pick: 'Mulai dari skill, karena tidak perlu akun. Tambahkan MCP kalau asisten Anda tidak bisa membuka internet sendiri, atau kalau Anda ingin mengusulkan kata atas nama Anda.',
    mcp: 'Asisten AI (MCP)', signin: 'MCP perlu akun gratis. Masuk untuk membuat kunci dan melihat cara menghubungkannya.', login: 'Masuk', register: 'Daftar gratis',
  },
  en: {
    title: 'Aksara Bali for AI assistants', lede: 'AI assistants often get Balinese script wrong. With the skill or MCP server from here, they use our converter and dictionary.',
    ask: 'Things to ask', examples: ['Write the name "Wayan Sudarma" in Balinese script.', 'What is the polite Balinese word for "eat", about someone I honour?', 'Make ten easy exercises for reading Balinese script.'],
    pick: 'Start with the skill, since it needs no account. Add MCP if your assistant cannot open the web by itself, or if you want to suggest words under your name.',
    mcp: 'AI assistants (MCP)', signin: 'MCP needs a free account. Sign in to create a key and see how to connect.', login: 'Sign in', register: 'Create a free account',
  },
}

export default function AiPage({ locale, setLocale }) {
  const { user, loading } = useAuth()
  const [darkMode, setDarkMode] = useState(false)
  const lang = locale === 'en' ? 'en' : 'id'
  const t = T[lang]
  useEffect(() => { setDarkMode(localStorage.getItem('aksara-dark-mode') === 'true') }, [])

  return (
    <>
      <Head>
        <title>{`${t.title} | Aksara Bali`}</title>
        <meta name="description" content={t.lede} />
        <meta key="og:title" property="og:title" content={t.title} />
        <meta key="og:description" property="og:description" content={t.lede} />
        <meta key="og:url" property="og:url" content={URL} />
        <link key="canonical" rel="canonical" href={URL} />
      </Head>
      <div style={{ minHeight: '100vh', background: 'var(--ground)', color: 'var(--ink)', fontFamily: 'var(--font-sans)' }}>
        <Navbar
          darkMode={darkMode}
          onToggleDarkMode={() => { const n = !darkMode; setDarkMode(n); localStorage.setItem('aksara-dark-mode', n) }}
          locale={locale || 'id'}
          onToggleLocale={() => setLocale && setLocale(locale === 'id' ? 'en' : 'id')}
        />
        <main className="dash">
          <div className="page-head">
            <h1 className="page-title">{t.title}</h1>
            <p className="page-lede">{t.lede}</p>
          </div>
          <section className="dash-card">
            <h2 className="dash-card__title">{t.ask}</h2>
            <ul className="dash-examples">{t.examples.map(e => <li key={e}>{e}</li>)}</ul>
          </section>
          <p className="dash-note" style={{ marginBottom: 20 }}>{t.pick}</p>
          <SkillCard locale={lang} />
          {user ? <ApiKeys locale={lang} /> : (
            <section id="api" className="dash-card">
              <h2 className="dash-card__title"><KeyRound size={18} /> {t.mcp}</h2>
              <p className="dash-note" style={{ marginBottom: 16 }}>{t.signin}</p>
              <div className="dash-links" aria-busy={loading}>
                <a href="/auth/login/?next=/ai/" className="dash-button">{t.login}</a>
                <a href="/auth/register/" className="dash-button is-quiet">{t.register}</a>
              </div>
            </section>
          )}
        </main>
        <Footer darkMode={darkMode} locale={locale || 'id'} />
      </div>
    </>
  )
}
