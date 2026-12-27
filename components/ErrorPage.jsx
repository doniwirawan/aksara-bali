import Head from 'next/head'
import { useEffect, useState } from 'react'
import Navbar from './Navbar'
import Footer from './Footer'

const T = {
  id: {
    404: ['Halaman tidak ditemukan', 'Alamatnya mungkin salah ketik, atau halamannya sudah dipindahkan.'],
    500: ['Ada gangguan di situs kami', 'Halaman ini gagal ditampilkan. Coba muat ulang. Jika masih gagal, kembali lagi beberapa menit lagi.'],
    reload: 'Muat ulang', home: 'Ke konverter', more: 'Atau buka halaman lain:',
    links: [['/translate/', 'Kamus'], ['/practice/', 'Latihan'], ['/aksara/', 'Daftar aksara'], ['/blog/', 'Blog'], ['/faq/', 'FAQ']],
  },
  en: {
    404: ['Page not found', 'The address may be mistyped, or the page has moved.'],
    500: ['Something went wrong on our site', 'This page could not be shown. Try reloading. If it still fails, come back in a few minutes.'],
    reload: 'Reload', home: 'Go to the converter', more: 'Or open another page:',
    links: [['/translate/', 'Dictionary'], ['/practice/', 'Practice'], ['/aksara/', 'Script chart'], ['/blog/', 'Blog'], ['/faq/', 'FAQ']],
  },
}

const DIGITS = { 404: '᭔᭐᭔', 500: '᭕᭐᭐' }
const cta = { padding: '12px 20px', fontSize: 15, fontWeight: 600, borderRadius: 0, textDecoration: 'none', cursor: 'pointer', fontFamily: 'inherit' }

// `bare` leaves out the site header and footer, in case one of them is what broke.
export default function ErrorPage({ code, locale, setLocale, bare }) {
  const [darkMode, setDarkMode] = useState(false)
  useEffect(() => { try { setDarkMode(localStorage.getItem('aksara-dark-mode') === 'true') } catch { /* private mode */ } }, [])
  const lang = locale === 'en' ? 'en' : 'id'
  const t = T[lang]
  const [title, body] = t[code]
  const primary = { ...cta, background: 'var(--red)', color: '#fff', border: '1px solid var(--red)' }
  const secondary = { ...cta, background: 'transparent', color: 'var(--ink)', border: '1px solid var(--line-strong)' }

  return (
    <>
      <Head>
        <title>{`${title} | Aksara Bali`}</title>
        <meta name="robots" content="noindex" />
      </Head>
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--ground)', color: 'var(--ink)', fontFamily: 'var(--font-sans)' }}>
        {!bare && (
          <Navbar
            darkMode={darkMode}
            onToggleDarkMode={() => { const n = !darkMode; setDarkMode(n); localStorage.setItem('aksara-dark-mode', n) }}
            locale={lang}
            onToggleLocale={() => setLocale && setLocale(lang === 'id' ? 'en' : 'id')}
          />
        )}
        <main style={{ flex: 1, width: '100%', maxWidth: 720, margin: '0 auto', padding: '56px 16px 72px' }}>
          <p style={{ margin: 0, color: 'var(--accent)' }}>
            <span aria-hidden="true" style={{ fontFamily: 'var(--font-balinese)', fontSize: 72, lineHeight: 1.6 }}>{DIGITS[code]}</span>
            <span style={{ marginLeft: 16, fontWeight: 700, color: 'var(--mute)' }}>= {code}</span>
          </p>
          <h1 className="page-title" style={{ margin: '8px 0 16px' }}>{title}</h1>
          <p style={{ fontSize: 17, lineHeight: 1.6, color: 'var(--mute)', maxWidth: '55ch' }}>{body}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, margin: '28px 0 36px' }}>
            {code === 500 && <button type="button" onClick={() => window.location.reload()} style={primary}>{t.reload}</button>}
            <a href="/" style={code === 500 ? secondary : primary}>{t.home}</a>
          </div>
          <nav aria-label={t.more} style={{ borderTop: '1px solid var(--line)', paddingTop: 16, fontSize: 15, display: 'flex', flexWrap: 'wrap', gap: '8px 20px' }}>
            <span style={{ color: 'var(--mute)' }}>{t.more}</span>
            {t.links.map(([href, label]) => <a key={href} href={href} style={{ color: 'var(--ink)' }}>{label}</a>)}
          </nav>
        </main>
        {!bare && <Footer darkMode={darkMode} locale={lang} />}
      </div>
    </>
  )
}
