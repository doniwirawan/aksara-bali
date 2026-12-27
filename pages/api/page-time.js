// POST /api/page-time/ { items: [{ id, visit, path, seconds }] }: active time per page (utils/pageTime.js)
// GET  /api/page-time/?tz=480: the last 30 days, admin only. tz = minutes ahead of UTC.
import { query, utc } from '../../utils/db'
import { isAdmin } from '../../utils/auth'
import { apiError } from '../../utils/errors'
import { lastDays, minutesAhead } from '../../utils/days'

const ID = /^[0-9a-f]{16}$/
const valid = (i) => ID.test(i?.id) && ID.test(i.visit) && typeof i.path === 'string' && i.path.startsWith('/')
  && Number.isInteger(i.seconds) && i.seconds >= 1 && i.seconds <= 14400

const average = (list) => (list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : null)
function median(list) {
  if (!list.length) return null
  const s = [...list].sort((a, b) => a - b)
  const mid = s.length >> 1
  return Math.round(s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2)
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  try {
    if (req.method === 'POST') {
      const items = req.body?.items
      if (!Array.isArray(items) || !items.length || items.length > 20 || !items.every(valid)) return res.status(400).json(apiError('invalid'))
      const now = utc()
      // IGNORE: the browser repeats what it is not sure has arrived.
      await query('INSERT IGNORE INTO page_time (id, visit, path, seconds, created_at) VALUES ?',
        [items.map(i => [i.id, i.visit, `${i.path.split(/[?#]/)[0].replace(/\/+$/, '')}/`.slice(0, 200), i.seconds, now])])
      return res.status(200).json({ success: true })
    }
    if (req.method === 'GET') {
      if (!await isAdmin(req)) return res.status(401).json(apiError('auth'))
      const tz = minutesAhead(req)
      const since = utc(new Date(Date.now() - 30 * 864e5))
      const [visits, pages, days] = await Promise.all([
        query('SELECT SUM(seconds) AS s, COUNT(DISTINCT path) AS pages FROM page_time WHERE created_at > ? GROUP BY visit', [since]),
        query(`SELECT path, SUM(seconds) AS total, COUNT(DISTINCT visit) AS visits FROM page_time
          WHERE created_at > ? GROUP BY path ORDER BY total DESC LIMIT 20`, [since]),
        query(`SELECT DATE_FORMAT(created_at + INTERVAL ? MINUTE, '%Y-%m-%d') AS day, CAST(CEIL(SUM(seconds) / 60) AS SIGNED) AS n
          FROM page_time WHERE created_at > ? GROUP BY day`, [tz, since]),
      ])
      const seconds = visits.map(v => Number(v.s))
      return res.status(200).json({
        visits: visits.length,
        average: average(seconds),
        median: median(seconds),
        pagesPerVisit: visits.length ? Math.round(visits.reduce((n, v) => n + v.pages, 0) / visits.length * 10) / 10 : null,
        total: seconds.reduce((a, b) => a + b, 0),
        pages: pages.map(p => ({ path: p.path, visits: p.visits, average: Math.round(p.total / p.visits) })),
        days: lastDays(tz, { minutes: days.map(d => ({ day: d.day, n: Number(d.n) })) }),
      })
    }
  } catch (err) {
    console.error('Page time error:', err)
    return res.status(500).json(apiError('server'))
  }
  res.status(405).json({ error: 'Method not allowed' })
}
