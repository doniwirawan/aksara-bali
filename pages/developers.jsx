import Head from 'next/head'
import { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { SKILL, SKILL_INSTALL, SKILL_ZIP } from '../components/ApiKeys'

const URL = 'https://aksarabali.org/developers/'
const MCP = 'https://aksarabali.org/api/mcp/'

// [name, Indonesian, English]
const TOOLS = [
  ['convert_to_balinese', 'Latin ke aksara Bali', 'Latin to Balinese script'],
  ['convert_to_latin', 'Aksara Bali ke Latin', 'Balinese script to Latin'],
  ['search_dictionary', 'Cari kata Indonesia atau Bali, dengan tingkat tutur', 'Find an Indonesian or Balinese word, with speech levels'],
  ['get_practice_words', 'Kata latihan', 'Practice words'],
  ['list_articles, get_article', 'Baca artikel blog', 'Read the blog'],
  ['suggest_word', 'Usulkan kata kamus atau kuis; ditinjau dulu', 'Suggest a dictionary or quiz word; reviewed first'],
  ['list_suggestions, review_suggestion', 'Pengelola: tinjau usulan', 'Maintainers: review suggestions'],
  ['save_article, list_faq, save_faq, get_site_stats', 'Admin: kelola blog, FAQ, dan lihat statistik', 'Admin: manage the blog and FAQ, see statistics'],
]
const REST = [
  ['GET /api/convert/?text=om', 'Latin ke aksara Bali; tambahkan &to=latin untuk sebaliknya', 'Latin to Balinese script; add &to=latin for the reverse'],
  ['GET /api/dictionary/?q=rumah', 'Cari di kamus; which=kuno untuk Bali Kuno, limit sampai 100', 'Search the dictionary; which=kuno for Old Balinese, limit up to 100'],
  ['GET /api/words/?difficulty=easy', 'Kata latihan', 'Practice words'],
  ['GET /api/kamus-changes/', 'Perubahan kamus dari komunitas', 'Community changes to the dictionary'],
  ['GET /api/blog-posts/?slug=…', 'Satu artikel; tanpa slug, semua artikel', 'One article; all of them without slug'],
  ['POST /api/dictionary-suggestions/', 'Usulkan kata: indonesian, andap, singgih, sor, mider, note', 'Suggest a word: indonesian, andap, singgih, sor, mider, note'],
]
const REST_KEY = [
  ['GET /api/progress/', 'Progres belajar Anda', 'Your learning progress'],
  ['GET /api/contributor/', 'Usulan Anda', 'Your suggestions'],
  ['PATCH, DELETE /api/contributor/', 'Ubah atau tarik usulan yang belum ditinjau: {id, ...}', 'Edit or withdraw a suggestion that is still waiting: {id, ...}'],
  ['GET, PUT /api/dictionary-suggestions/', 'Pengelola: daftar usulan, lalu {id, status}; sertakan kata yang diperbaiki saat menerima', 'Maintainers: list suggestions, then {id, status}; add corrected words when accepting'],
  ['POST, PUT, DELETE /api/blog-posts/', 'Admin: buat, ubah, hapus artikel', 'Admin: create, change, delete articles'],
  ['POST, PUT, DELETE /api/faq-items/', 'Admin: buat, ubah, hapus FAQ', 'Admin: create, change, delete FAQ items'],
  ['GET /api/admin-users/, /api/email-leads/', 'Admin: daftar pengguna dan email (hanya baca)', 'Admin: list users and emails (read only)'],
]

const T = {
  id: {
    title: 'API dan MCP', meta: 'API dan server MCP Aksara Bali untuk pengembang dan asisten AI', lede: 'Pakai konverter dan kamus Aksara Bali dari program Anda, atau langsung dari asisten AI. Gratis. REST API untuk data publik bisa dipakai tanpa akun; MCP perlu kunci dari akun Anda.',
    mcp: 'Hubungkan asisten AI (MCP)', mcpText: ['Masuk dan buat kunci di ', 'halaman AI', ', lalu tambahkan alamat ini sebagai konektor khusus dengan header Authorization berisi Bearer dan kunci Anda:'], claude: 'Claude Code',
    json: 'Aplikasi lain dengan berkas konfigurasi', tools: 'Alat yang tersedia', skill: 'Skill untuk agen', skillText: 'Skill ini mengajari agen kapan harus menerjemahkan, kapan mengonversi, dan tingkat tutur mana yang dipakai:',
    rest: 'REST API', restText: 'Semua jawaban berupa JSON. Pakai alamat dengan garis miring di akhir.', key: 'Dengan kunci API', keyText: ['Buat kunci di ', 'dashboard', ', lalu kirim sebagai header. Kunci punya hak yang sama dengan akun Anda, kecuali mengubah akun: itu hanya bisa lewat peramban.'],
    rules: 'Ketentuan', rulesText: 'Sebagian isi kamus berlisensi CC BY-NC 4.0: sebutkan sumber di kolom source, dan jangan dipakai komersial. Teks konversi maksimal 5.000 karakter. Usulan dibatasi 40 per jam, MCP 300 panggilan per jam per akun.',
  },
  en: {
    title: 'API and MCP', meta: 'The Aksara Bali API and MCP server for developers and AI assistants', lede: 'Use the Balinese script converter and dictionary from your own program, or straight from an AI assistant. Free. The REST API needs no account for public data; MCP needs a key from your account.',
    mcp: 'Connect an AI assistant (MCP)', mcpText: ['Sign in and create a key on the ', 'AI page', ', then add this address as a custom connector, with an Authorization header holding Bearer and your key:'], claude: 'Claude Code',
    json: 'Other apps with a configuration file', tools: 'Tools', skill: 'Agent skill', skillText: 'The skill teaches an agent when to translate, when to convert, and which speech level to use:',
    rest: 'REST API', restText: 'Every answer is JSON. Keep the slash at the end of the address.', key: 'With an API key', keyText: ['Create a key on your ', 'dashboard', ' and send it as a header. A key can do what your account can, except change accounts: that takes a browser.'],
    rules: 'Terms', rulesText: 'Parts of the dictionary are CC BY-NC 4.0: credit the sources in the source field and keep use non-commercial. Conversions take up to 5,000 characters. Suggestions are limited to 40 an hour, MCP to 300 calls an hour per account.',
  },
}

export default function DevelopersPage({ locale, setLocale }) {
  const [darkMode, setDarkMode] = useState(false)
  const lang = locale === 'en' ? 'en' : 'id'
  const t = T[lang]
  useEffect(() => { setDarkMode(localStorage.getItem('aksara-dark-mode') === 'true') }, [])

  const table = (rows) => (
    <table><tbody>{rows.map(([name, id, en]) => <tr key={name}><td>{name}</td><td>{lang === 'en' ? en : id}</td></tr>)}</tbody></table>
  )

  return (
    <>
      <Head>
        <title>{`${t.title} | Aksara Bali`}</title>
        <meta name="description" content={t.meta} />
        <meta key="og:title" property="og:title" content={`${t.title} | Aksara Bali`} />
        <meta key="og:description" property="og:description" content={t.meta} />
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
        <main className="dash dash-doc">
          <h1 className="page-title" style={{ marginBottom: 14 }}>{t.title}</h1>
          <p className="page-lede">{t.lede}</p>

          <h2 id="mcp">{t.mcp}</h2>
          <p className="dash-note">{t.mcpText[0]}<a href="/ai/">{t.mcpText[1]}</a>{t.mcpText[2]}</p>
          <pre>{MCP}</pre>
          <h3>{t.claude}</h3>
          <pre>{`claude mcp add --transport http aksara-bali ${MCP} --header "Authorization: Bearer aksb_..."`}</pre>
          <h3>{t.json}</h3>
          <pre>{JSON.stringify({ mcpServers: { 'aksara-bali': { type: 'http', url: MCP, headers: { Authorization: 'Bearer aksb_...' } } } }, null, 2)}</pre>
          <h3>{t.tools}</h3>
          {table(TOOLS)}

          <h2 id="skill">{t.skill}</h2>
          <p className="dash-note">{t.skillText}</p>
          <pre>{SKILL_INSTALL}</pre>
          <p className="dash-links">
            <a href={SKILL_ZIP} download="aksara-bali.zip" data-track="skill-download">{lang === 'en' ? 'Download (.zip)' : 'Unduh (.zip)'}</a>
            <a href={SKILL}>GitHub</a>
          </p>

          <h2 id="rest">{t.rest}</h2>
          <p className="dash-note">{t.restText}</p>
          <pre>{'curl "https://aksarabali.org/api/convert/?text=om+swastyastu"'}</pre>
          {table(REST)}
          <h3>{t.key}</h3>
          <p className="dash-note">{t.keyText[0]}<a href="/dashboard/#api">{t.keyText[1]}</a>{t.keyText[2]}</p>
          <pre>{'curl -H "Authorization: Bearer aksb_..." https://aksarabali.org/api/progress/'}</pre>
          {table(REST_KEY)}

          <h2>{t.rules}</h2>
          <p className="dash-note">{t.rulesText}</p>
        </main>
        <Footer darkMode={darkMode} locale={locale || 'id'} />
      </div>
    </>
  )
}
