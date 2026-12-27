import ActivityChart from '../ActivityChart'
import { Empty, Head2, Ranking, Stats, useLoad } from './shared'

export default function Visits({ report, overview, refresh }) {
  const events = useLoad('/api/events', report)
  const posts = useLoad('/api/blog-posts', report)
  const e = events.data
  const titles = Object.fromEntries((posts.data || []).map(p => [p.slug, p.title]))
  const link = (path, text = path) => <a href={path} target="_blank" rel="noreferrer">{text}</a>

  return (
    <>
      <Head2 title="Kunjungan" busy={events.busy} onReload={() => { refresh(); events.reload() }} />
      <section className="dash-card">
        <Stats items={[[e?.pageViews, 'halaman dibuka'], [e?.clicks, 'klik tercatat'], [e?.last7d, 'kunjungan dan klik, 7 hari'], [e?.apkDownloads, 'klik tombol unduh APK']]} />
        {overview && <ActivityChart days={overview.days} locale="id" series={{ visits: 'kunjungan' }} noun="kunjungan" />}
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
