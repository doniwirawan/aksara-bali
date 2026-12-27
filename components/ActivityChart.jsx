import { useState } from 'react'

// One bar per day, last 30 days. The line above names the day in focus.
export default function ActivityChart({ days, locale }) {
  const en = locale === 'en'
  const [active, setActive] = useState(null)
  const count = (d) => d.quiz + d.writing + d.conversions
  const max = Math.max(...days.map(count), 1)
  const total = days.reduce((sum, d) => sum + count(d), 0)
  const date = (d) => new Date(`${d.day}T00:00`).toLocaleDateString(en ? 'en' : 'id', { day: 'numeric', month: 'short' })
  const detail = (d) => `${date(d)}: ${d.quiz} ${en ? 'quizzes' : 'kuis'}, ${d.writing} ${en ? 'writing' : 'tulis'}, ${d.conversions} ${en ? 'conversions' : 'konversi'}`

  return (
    <figure className="dash-activity">
      <figcaption>{active === null
        ? (en ? `${total} activities in the last 30 days` : `${total} kegiatan dalam 30 hari terakhir`)
        : detail(days[active])}</figcaption>
      <div className="dash-activity__bars" role="list" onMouseLeave={() => setActive(null)}>
        {days.map((d, i) => (
          <div key={d.day} role="listitem" aria-label={detail(d)} className={active === i ? 'is-active' : undefined}
            onMouseEnter={() => setActive(i)} onClick={() => setActive(i)}>
            <span style={{ height: count(d) ? `${Math.max(count(d) / max * 100, 6)}%` : 2 }} data-empty={count(d) === 0 || undefined} />
          </div>
        ))}
      </div>
      <div className="dash-activity__axis" aria-hidden="true"><span>{date(days[0])}</span><span>{en ? 'Today' : 'Hari ini'}</span></div>
    </figure>
  )
}
