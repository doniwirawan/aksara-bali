import Head from 'next/head'
import { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import {
  ANGKA, ARDHASWARA, CHART_TEXT, DINGDONG, GANTUNGAN, PANGANGGE, SASAK, SWALALITA, SWARA, TENGENAN, WIKI, WRESASTRA,
} from '../utils/aksaraChart'

const URL = 'https://aksarabali.org/aksara/'

export default function AksaraPage({ locale, setLocale }) {
  const [darkMode, setDarkMode] = useState(false)
  const [copied, setCopied] = useState('')
  const lang = locale === 'en' ? 'en' : 'id'
  const t = CHART_TEXT[lang]

  useEffect(() => { setDarkMode(localStorage.getItem('aksara-dark-mode') === 'true') }, [])
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(''), 1600)
    return () => clearTimeout(timer)
  }, [copied])

  const copy = (g) => navigator.clipboard?.writeText(g).then(() => setCopied(g), () => {})

  const Chart = ({ items, wide }) => (
    <div className={`aksara-chart${wide ? ' is-wide' : ''}`}>
      {items.map(([glyph, reading, name]) => (
        <button key={glyph} type="button" onClick={() => copy(glyph)} className="aksara-chart__cell">
          <span className="aksara-chart__glyph" lang="ban-Bali">{glyph}</span>
          <strong>{reading}</strong>
          {name && <span className="aksara-chart__name">{name}</span>}
        </button>
      ))}
    </div>
  )

  const BODY = {
    wresastra: <Chart items={WRESASTRA} />, swalalita: <Chart items={SWALALITA} />, swara: <Chart items={SWARA} />,
    pangangge: <Chart items={PANGANGGE} />, tengenan: <Chart items={TENGENAN} />, ardhaswara: <Chart items={ARDHASWARA} />,
    gantungan: <Chart items={GANTUNGAN} />, angka: <Chart items={ANGKA} />, tanda: <Chart items={t.marks} wide />,
    ejaan: (
      <dl className="aksara-rules">
        {t.rules.map(([name, body]) => <div key={name}><dt>{name}</dt><dd>{body}</dd></div>)}
      </dl>
    ),
    singkatan: <Chart items={t.abbr} wide />, modre: <Chart items={t.modre} wide />, asing: <Chart items={t.foreign} wide />,
    sasak: <Chart items={SASAK} />, dingdong: <Chart items={DINGDONG} />,
    sejarah: <p className="aksara-text">{t.history}</p>,
  }

  return (
    <>
      <Head>
        <title>{t.metaTitle}</title>
        <meta name="description" content={t.metaDesc} />
        <meta key="og:title" property="og:title" content={t.metaTitle} />
        <meta key="og:description" property="og:description" content={t.metaDesc} />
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
        <main style={{ maxWidth: 1040, margin: '0 auto', padding: '40px 16px 0' }}>
          <h1 className="page-title" style={{ marginBottom: 14 }}>{t.title}</h1>
          <p className="aksara-text" style={{ fontSize: 17 }}>{t.lede}</p>

          <nav aria-label={t.contents} className="aksara-toc">
            {Object.entries(t.sections).map(([id, [title]]) => <a key={id} href={`#${id}`}>{title.split(':')[0]}</a>)}
          </nav>

          {Object.entries(t.sections).map(([id, [title, intro]]) => (
            <section key={id} id={id} style={{ marginTop: 44, scrollMarginTop: 80 }}>
              <h2 style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em', margin: '0 0 6px' }}>{title}</h2>
              {intro && <p className="aksara-text" style={{ marginBottom: 14 }}>{intro}</p>}
              {BODY[id]}
            </section>
          ))}

          <p style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 24px', margin: '44px 0 0', fontWeight: 700 }}>
            <a href="/" style={{ color: 'var(--accent)' }}>{t.tools[0]}</a>
            <a href="/practice/" style={{ color: 'var(--accent)' }}>{t.tools[1]}</a>
          </p>

          <section style={{ marginTop: 32, paddingTop: 20, borderTop: '1px solid var(--line)' }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 6px' }}>{t.sourceTitle}</h2>
            <p className="aksara-text" style={{ fontSize: 14 }}>
              {t.source[0]}<a href={WIKI} target="_blank" rel="noopener noreferrer">{t.source[1]}</a>{t.source[2]}
              <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="license noopener noreferrer">CC BY-SA 4.0</a>{t.source[3]}
            </p>
          </section>
        </main>
        <div role="status" className={`aksara-toast${copied ? ' is-on' : ''}`}>{copied && t.copied(copied)}</div>
        <Footer darkMode={darkMode} locale={locale || 'id'} />
      </div>
    </>
  )
}
