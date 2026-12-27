import Head from 'next/head'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import ReviewQueue, { Forms } from '../components/ReviewQueue'
import { useAuth } from '../context/AuthContext'
import { errorText } from '../utils/errors'
import { communityOverview } from '../utils/community'
import { contributorPath } from '../utils/contributorPath'

const URL = 'https://aksarabali.org/contribute/'

const T = {
  id: {
    title: 'Kamus ini milik kita bersama',
    lede: 'Siapa pun boleh menambah kata, memperbaiki entri kamus bahasa Bali, dan menambah kata kuis. Setiap usulan ditinjau dulu, lalu langsung tampil dengan nama penyumbangnya.',
    metaTitle: 'Kontribusi untuk Kamus Bahasa Bali | Aksara Bali',
    suggest: 'Usulkan atau sunting kata', quiz: 'Tambah kata kuis', join: 'Daftar', manage: 'Kelola orang', queue: 'Kelola usulan', mine: 'Halaman saya',
    rolesTitle: 'Cara ikut serta',
    roles: [
      ['Siapa saja', 'Cari kata di kamus, lalu tambahkan yang belum ada atau sunting yang keliru. Tidak perlu akun.'],
      ['Pendukung', 'Daftar gratis dengan nama tampilan. Usulan Anda tercatat atas nama Anda, dan bisa diubah atau ditarik di dashboard selama belum ditinjau.'],
      ['Pengelola', 'Penutur atau pengajar yang menerima, memperbaiki, atau menolak usulan. Lamar saat mendaftar atau dari dashboard; admin yang menyetujui.'],
    ],
    maintainers: 'Pengelola', supporters: 'Pendukung', noMaintainers: 'Belum ada pengelola. Kami mencari penutur dan pengajar bahasa Bali.', noSupporters: 'Belum ada pendukung terdaftar. Jadilah yang pertama.',
    history: 'Perubahan terbaru', noHistory: 'Belum ada perubahan yang diterima.',
    counts: (a, p) => `${a} perubahan diterima, ${p} menunggu ditinjau`,
    kind: { add: 'menambahkan', edit: 'menyunting', flag: 'melaporkan', quiz: 'menambah kata kuis' },
    guest: (n) => `${n} (tanpa akun)`, anon: 'Anonim', reviewed: 'ditinjau oleh', accepted: 'diterima', before: 'Semula',
  },
  en: {
    title: 'This dictionary belongs to all of us',
    lede: 'Anyone can add words, correct entries in the Balinese dictionary, and add quiz words. Each suggestion is reviewed, then appears straight away with its contributor’s name.',
    metaTitle: 'Contribute to the Balinese Dictionary | Aksara Bali',
    suggest: 'Suggest or edit a word', quiz: 'Add a quiz word', join: 'Register', manage: 'Manage people', queue: 'Manage suggestions', mine: 'My page',
    rolesTitle: 'Ways to take part',
    roles: [
      ['Anyone', 'Search the dictionary, then add what is missing or edit what is wrong. No account needed.'],
      ['Supporters', 'Register for free with a public name. Your suggestions are credited to you, and you can edit or withdraw them on your dashboard until they are reviewed.'],
      ['Maintainers', 'Speakers or teachers who accept, correct or reject suggestions. Apply when you register or from your dashboard; the admin approves.'],
    ],
    maintainers: 'Maintainers', supporters: 'Supporters', noMaintainers: 'No maintainers yet. We are looking for Balinese speakers and teachers.', noSupporters: 'No registered supporters yet. Be the first.',
    history: 'Recent changes', noHistory: 'No accepted changes yet.',
    counts: (a, p) => `${a} accepted changes, ${p} waiting for review`,
    kind: { add: 'added', edit: 'edited', flag: 'reported', quiz: 'added a quiz word:' },
    guest: (n) => `${n} (no account)`, anon: 'Anonymous', reviewed: 'reviewed by', accepted: 'accepted', before: 'Before',
  },
}

export async function getServerSideProps({ res }) {
  try {
    return { props: { overview: JSON.parse(JSON.stringify(await communityOverview())) } }
  } catch (err) {
    console.error('Contribute page error:', err.message)
    res.statusCode = 503
    return { props: { overview: null } }
  }
}

export default function ContributePage({ locale, setLocale, overview }) {
  const [darkMode, setDarkMode] = useState(false)
  const router = useRouter()
  const { user, isAdmin, isReviewer } = useAuth()
  const t = T[locale === 'en' ? 'en' : 'id']

  useEffect(() => { setDarkMode(localStorage.getItem('aksara-dark-mode') === 'true') }, [])

  const heading = { fontSize: 20, fontWeight: 800, letterSpacing: '-0.02em', margin: '0 0 12px' }
  const muted = { color: 'var(--mute)', fontSize: 15, lineHeight: 1.6, margin: 0 }
  const list = { listStyle: 'none', padding: 0, margin: 0 }
  const cta = { display: 'inline-flex', alignItems: 'center', minHeight: 46, padding: '0 18px', fontWeight: 700, fontSize: 15, textDecoration: 'none' }

  const People = ({ title, people, empty }) => (
    <section>
      <h2 style={heading}>{title}</h2>
      {people.length ? (
        <ul style={list}>
          {people.map(p => (
            <li key={p.name} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '9px 0', borderTop: '1px solid var(--line)', fontSize: 15 }}>
              <span style={{ fontWeight: 600, overflowWrap: 'anywhere' }}><a href={contributorPath(p.name)} style={{ color: 'var(--link)' }}>{p.name}</a></span>
              <span style={{ color: 'var(--mute)', whiteSpace: 'nowrap' }}>{p.accepted} {t.accepted}</span>
            </li>
          ))}
        </ul>
      ) : <p style={muted}>{empty}</p>}
    </section>
  )

  return (
    <>
      <Head>
        <title>{t.metaTitle}</title>
        <meta name="description" content={t.lede} />
        <meta key="og:title" property="og:title" content={t.metaTitle} />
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
        <main style={{ maxWidth: 960, margin: '0 auto', padding: '40px 16px 0' }}>
          <h1 className="page-title" style={{ marginBottom: 16 }}>{t.title}</h1>
          <p style={{ ...muted, fontSize: 17, maxWidth: '60ch' }}>{t.lede}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, margin: '24px 0 40px' }}>
            <a href="/translate/" data-track="contribute-suggest" style={{ ...cta, background: 'var(--red)', color: '#fff' }}>{t.suggest}</a>
            <a href="/practice/#tambah-kuis" data-track="contribute-quiz" style={{ ...cta, border: '1px solid var(--line-strong)', color: 'var(--ink)' }}>{t.quiz}</a>
            {!user && <a href="/auth/register/" data-track="contribute-register" style={{ ...cta, border: '1px solid var(--line-strong)', color: 'var(--ink)' }}>{t.join}</a>}
            {user && <a href={user.displayName ? contributorPath(user.displayName) : '/dashboard/#kontribusi'} style={{ ...cta, border: '1px solid var(--line-strong)', color: 'var(--ink)' }}>{t.mine}</a>}
            {isAdmin && <a href="/admin/?tab=users" style={{ ...cta, border: '1px solid var(--line-strong)', color: 'var(--ink)' }}>{t.manage}</a>}
            {isAdmin && <a href="/admin/?tab=kamus" style={{ ...cta, border: '1px solid var(--line-strong)', color: 'var(--ink)' }}>{t.queue}</a>}
          </div>

          {isReviewer && <ReviewQueue locale={locale} isAdmin={isAdmin} onChange={() => router.replace(router.asPath, undefined, { scroll: false })} />}

          <section style={{ marginTop: 40 }}>
            <h2 style={heading}>{t.rolesTitle}</h2>
            <dl style={{ margin: 0 }}>
              {t.roles.map(([name, body]) => (
                <div key={name} style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 24px', padding: '14px 0', borderTop: '1px solid var(--line)' }}>
                  <dt style={{ flex: '0 0 130px', fontWeight: 700 }}>{name}</dt>
                  <dd style={{ ...muted, flex: '1 1 300px' }}>{body}</dd>
                </div>
              ))}
            </dl>
          </section>

          {!overview && <p role="alert" style={{ color: 'var(--danger)', marginTop: 40 }}>{errorText('content', locale)}</p>}
          {overview && <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 40, marginTop: 40 }}>
            <People title={t.maintainers} people={overview.maintainers} empty={t.noMaintainers} />
            <People title={t.supporters} people={overview.supporters} empty={t.noSupporters} />
          </div>

          <section style={{ marginTop: 40 }}>
            <h2 style={{ ...heading, marginBottom: 4 }}>{t.history}</h2>
            <p style={{ ...muted, fontSize: 14, marginBottom: 12 }}>{t.counts(overview.accepted, overview.pending)}</p>
            {overview.recent.length ? (
              <ul style={list}>
                {overview.recent.map(c => (
                  <li key={c.id} style={{ padding: '12px 0', borderTop: '1px solid var(--line)', fontSize: 15, lineHeight: 1.6, overflowWrap: 'anywhere' }}>
                    <strong>{c.name ? <a href={contributorPath(c.name)} style={{ color: 'inherit' }}>{c.name}</a> : (c.guest ? t.guest(c.guest) : t.anon)}</strong> {t.kind[c.kind]} <strong>{c.indonesian}</strong>
                    {c.kind !== 'flag' && <div><Forms item={c} /></div>}
                    {c.kind !== 'add' && c.reported_entry && <div style={{ color: 'var(--mute)' }}>{t.before}: {c.reported_entry}</div>}
                    <div style={{ color: 'var(--mute)', fontSize: 13 }}>
                      {c.reviewed_at?.slice(0, 10)}{c.reviewer ? `, ${t.reviewed} ${c.reviewer}` : ''}
                    </div>
                  </li>
                ))}
              </ul>
            ) : <p style={muted}>{t.noHistory}</p>}
          </section>
          </>}
        </main>
        <Footer darkMode={darkMode} locale={locale || 'id'} />
      </div>
    </>
  )
}
