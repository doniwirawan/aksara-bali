// GET /api/admin-overview/?tz=480: what waits for the admin, totals, and the last
// 30 days of visits and practice. tz = minutes ahead of UTC.
import { query, utc } from '../../utils/db'
import { isAdmin } from '../../utils/auth'
import { apiError } from '../../utils/errors'
import { lastDays, minutesAhead } from '../../utils/days'

const PER_DAY = {
  visits: ['events', "type = 'page_view' AND"],
  quiz: ['quiz_results', ''],
  writing: ['writing_checks', ''],
  conversions: ['conversions', ''],
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  try {
    if (!await isAdmin(req)) return res.status(401).json(apiError('auth'))

    const tz = minutesAhead(req)
    const since = utc(new Date(Date.now() - 31 * 864e5))
    const keys = Object.keys(PER_DAY)
    const [[counts], ...series] = await Promise.all([
      query(`SELECT
        (SELECT COUNT(*) FROM dictionary_suggestions WHERE status = 'pending') AS suggestions,
        (SELECT COUNT(*) FROM users WHERE maintainer_applied_at IS NOT NULL) AS applications,
        (SELECT COUNT(*) FROM blog_posts WHERE published = 0) AS drafts,
        (SELECT COUNT(*) FROM users) AS users,
        (SELECT COUNT(DISTINCT email) FROM email_leads) AS emails`),
      ...keys.map(key => query(
        `SELECT DATE_FORMAT(created_at + INTERVAL ? MINUTE, '%Y-%m-%d') AS day, COUNT(*) AS n
         FROM ${PER_DAY[key][0]} WHERE ${PER_DAY[key][1]} created_at > ? GROUP BY day`, [tz, since])),
    ])

    return res.status(200).json({ ...counts, days: lastDays(tz, Object.fromEntries(keys.map((key, i) => [key, series[i]]))) })
  } catch (err) {
    console.error('Admin overview error:', err)
    return res.status(500).json(apiError('server'))
  }
}
