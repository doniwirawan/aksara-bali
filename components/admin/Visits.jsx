import ActivityChart from '../ActivityChart'
import { Empty, Head2, Ranking, Stats, duration, number, useLoad } from './shared'

const timeUrl = () => `/api/page-time?tz=${-new Date().getTimezoneOffset()}`

export default function Visits({ report, overview, refresh }) {
  const events = useLoad('/api/events', report)
  const posts = useLoad('/api/blog-posts', report)
  const time = useLoad(timeUrl(), report)
  const e = events.data
  const spent = time.data
  const titles = Object.fromEntries((posts.data || []).map(p => [p.slug, p.title]))
  const link = (path, text = path) => <a href={path} target="_blank" rel="noreferrer">{text}</a>

  return (
    <>
      <Head2 title="Kunjungan" busy={events.busy || time.busy} onReload={() => { refresh(); events.reload(); time.reload() }} />
      <section className="dash-card">
        <Stats items={[[e?.pageViews, 'halaman dibuka'], [e?.clicks, 'klik tercatat'], [e?.last7d, 'kunjungan dan klik, 7 hari'], [e?.apkDownloads, 'klik tombol unduh APK']]} />
        {overview && <ActivityChart days={overview.days} locale="id" series={{ visits: 'kunjungan' }} noun="kunjungan" />}
      </section>
      <section className="dash-card">
        <h2 className="dash-card__title">Lama kunjungan, 30 hari terakhir</h2>
        {!spent ? <Empty>{time.busy && 'Memuat...'}</Empty> : (
          <>
            <Stats items={[[duration(spent.average), 'rata-rata per kunjungan'], [duration(spent.median), 'median per kunjungan'], [spent.pagesPerVisit?.toLocaleString('id-ID'), 'halaman per kunjungan'], [spent.visits, 'kunjungan terukur']]} />
            <ActivityChart days={spent.days} locale="id" series={{ minutes: 'menit' }} noun="menit dipakai" />
            {spent.pages.length > 0 && (
              <div className="adm-scroll" style={{ marginTop: 20 }}>
                <table className="adm-table">
                  <thead><tr><th>Halaman</th><th className="is-number">Rata-rata lama</th><th className="is-number">Kunjungan</th></tr></thead>
                  <tbody>{spent.pages.map(p => <tr key={p.path}><td>{link(p.path)}</td><td className="is-number">{duration(p.average)}</td><td className="is-number">{number(p.visits)}</td></tr>)}</tbody>
                </table>
              </div>
            )}
            <p className="dash-note" style={{ marginTop: 16 }}>Hanya waktu saat halaman terlihat dan dipakai; berhenti dihitung setelah satu menit tanpa gerakan. Halaman admin tidak dihitung. Diukur sejak 27 Desember 2026.</p>
          </>
        )}
      </section>
      {!e ? <Empty>{events.busy && 'Memuat...'}</Empty> : (
        <div className="adm-columns">
          <Ranking title="Halaman terpopuler" items={e.topPages} empty="Belum ada kunjungan." label={path => link(path)} />
          <Ranking title="Klik terbanyak" items={e.topClicks} empty="Belum ada klik." />
          <Ranking title="Artikel terpopuler" items={e.topBlog} empty="Belum ada kunjungan artikel." label={slug => link(`/blog/${slug}/`, titles[slug] || slug)} />
        </div>
      )}
    </>
  )
}
