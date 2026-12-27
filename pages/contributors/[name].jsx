import Head from 'next/head'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import ContributorCard from '../../components/ContributorCard'
import ReviewQueue, { Forms } from '../../components/ReviewQueue'
import { useAuth } from '../../context/AuthContext'
import { errorText } from '../../utils/errors'
import { contributorPage } from '../../utils/community'
import { contributorPath } from '../../utils/contributorPath'

const T = {
  id: {
    maintainer: 'Pengelola', supporter: 'Pendukung', since: 'Bergabung', all: 'Semua kontributor', accepted: 'kata diterima', reviewed: 'usulan ditinjau',
    words: 'Kata yang diterima', none: (n) => `Belum ada kata dari ${n} yang diterima.`, mine: 'Belum ada kata Anda yang diterima. Usulkan yang pertama di kamus.', suggest: 'Usulkan kata',
    kind: { add: 'Kata baru', edit: 'Suntingan', flag: 'Laporan', quiz: 'Kata kuis' }, before: 'Semula',
    own: 'Ini halaman publik Anda. Bagian di bawah ini hanya terlihat oleh Anda.', meta: (n) => `Kontribusi ${n} untuk kamus bahasa Bali di Aksara Bali.`,
  },
  en: {
    maintainer: 'Maintainer', supporter: 'Supporter', since: 'Joined', all: 'All contributors', accepted: 'accepted words', reviewed: 'suggestions reviewed',
    words: 'Accepted words', none: (n) => `No accepted words from ${n} yet.`, mine: 'None of your words has been accepted yet. Suggest your first in the dictionary.', suggest: 'Suggest a word',
    kind: { add: 'New word', edit: 'Edit', flag: 'Report', quiz: 'Quiz word' }, before: 'Before',
    own: 'This is your public page. Only you can see the part below.', meta: (n) => `${n}’s contributions to the Balinese dictionary at Aksara Bali.`,
  },
}

export async function getServerSideProps({ params, res }) {
  try {
    const person = await contributorPage(params.name)
    return person ? { props: { person: JSON.parse(JSON.stringify(person)) } } : { notFound: true }
  } catch (err) {
    console.error('Contributor page error:', err.message)
    res.statusCode = 503
    return { props: { person: null } }
  }
}

export default function ContributorPage({ locale, setLocale, person }) {
  const [darkMode, setDarkMode] = useState(false)
  const router = useRouter()
  const { user, isAdmin, isReviewer } = useAuth()
  const lang = locale === 'en' ? 'en' : 'id'
  const t = T[lang]
  useEffect(() => { setDarkMode(localStorage.getItem('aksara-dark-mode') === 'true') }, [])

  const own = !!person && user?.displayName === person.name
  // After a rename this address no longer exists.
  const moved = useRef(false)
  useEffect(() => {
    if (own) moved.current = true
    else if (moved.current && user) router.replace(user.displayName ? contributorPath(user.displayName) : '/dashboard/#kontribusi')
  }, [own, user, router])
  const refresh = () => router.replace(router.asPath, undefined, { scroll: false })
  const date = (iso) => new Date(iso).toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric' })
  const url = person && `https://aksarabali.org${contributorPath(person.name)}`

  return (
    <>
      <Head>
        <title>{person ? `${person.name} | Aksara Bali` : 'Aksara Bali'}</title>
        {person && <meta name="description" content={t.meta(person.name)} />}
        {person && <meta key="og:title" property="og:title" content={`${person.name} | Aksara Bali`} />}
        {person && <meta key="og:url" property="og:url" content={url} />}
        {person && <link key="canonical" rel="canonical" href={url} />}
        {/* People's names stay out of search results until they have something to show. */}
        {!person?.accepted && <meta key="robots" name="robots" content="noindex" />}
      </Head>
      <div style={{ minHeight: '100vh', background: 'var(--ground)', color: 'var(--ink)', fontFamily: 'var(--font-sans)' }}>
        <Navbar
          darkMode={darkMode}
          onToggleDarkMode={() => { const n = !darkMode; setDarkMode(n); localStorage.setItem('aksara-dark-mode', n) }}
          locale={locale || 'id'}
          onToggleLocale={() => setLocale && setLocale(locale === 'id' ? 'en' : 'id')}
        />
        <main className="dash">
          {!person ? <p role="alert" className="dash-problem">{errorText('content', locale)}</p> : <>
            <header className="dash-head">
              <div>
                <h1 className="page-title">{person.name}</h1>
                <p className="dash-note">{person.maintainer ? t.maintainer : t.supporter} · {t.since} {date(person.since)}</p>
              </div>
              <div className="dash-head__actions">
                <a href="/contribute/" className="dash-button is-quiet">{t.all}</a>
                {own && <a href="/translate/" className="dash-button">{t.suggest}</a>}
              </div>
            </header>

            <section className="dash-card">
              <dl className="dash-stats">
                <div><dt>{t.accepted}</dt><dd>{person.accepted}</dd></div>
                {(person.maintainer || person.reviewed > 0) && <div><dt>{t.reviewed}</dt><dd>{person.reviewed}</dd></div>}
              </dl>
              <h2 className="dash-card__title" style={{ marginTop: 20 }}>{t.words}</h2>
              {person.words.length === 0 ? <p className="dash-note">{own ? t.mine : t.none(person.name)}</p> : (
                <ul className="dash-list">
                  {person.words.map(w => (
                    <li key={w.id} style={{ alignItems: 'baseline', flexWrap: 'wrap' }}>
                      <span style={{ flex: '1 1 240px' }}>
                        <strong>{w.indonesian}</strong><small>{t.kind[w.kind]}</small>
                        {w.kind !== 'flag' && <div><Forms item={w} /></div>}
                        {w.kind !== 'add' && w.reported_entry && <div style={{ color: 'var(--mute)' }}>{t.before}: {w.reported_entry}</div>}
                      </span>
                      <span style={{ color: 'var(--mute)' }}>{date(w.reviewed_at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {own && <>
              <p className="dash-note" style={{ margin: '32px 0 12px' }}>{t.own}</p>
              {isReviewer && <div style={{ marginBottom: 28 }}><ReviewQueue locale={locale} isAdmin={isAdmin} onChange={refresh} /></div>}
              <ContributorCard key={user.id} locale={locale} onPage />
            </>}
          </>}
        </main>
        <Footer darkMode={darkMode} locale={locale || 'id'} />
      </div>
    </>
  )
}
