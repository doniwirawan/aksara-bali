import { useState } from 'react'

const PRACTICE = {
  id: { noun: 'kegiatan', series: { quiz: 'kuis', writing: 'tulis', conversions: 'konversi' } },
  en: { noun: 'activities', series: { quiz: 'quizzes', writing: 'writing', conversions: 'conversions' } },
}

// One bar per day, last 30 days. The line above names the day in focus.
// `series` maps the keys to add up to their labels.
export default function ActivityChart({ days, locale, series, noun }) {
  const en = locale === 'en'
  const practice = PRACTICE[en ? 'en' : 'id']
  const labels = Object.entries(series || practice.series)
  const [active, setActive] = useState(null)
  const count = (d) => labels.reduce((sum, [key]) => sum + d[key], 0)
  const max = Math.max(...days.map(count), 1)
  const total = days.reduce((sum, d) => sum + count(d), 0)
  const date = (d) => new Date(`${d.day}T00:00`).toLocaleDateString(en ? 'en' : 'id', { day: 'numeric', month: 'short' })
  const detail = (d) => `${date(d)}: ${labels.map(([key, label]) => `${d[key]} ${label}`).join(', ')}`

  return (
    <figure className="dash-activity">
      <figcaption>{active === null
        ? `${total} ${noun || practice.noun} ${en ? 'in the last 30 days' : 'dalam 30 hari terakhir'}`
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
