// POST /api/events — log an analytics event (page_view, click, ...)
// GET  /api/events — aggregate stats for the admin dashboard

import { insert, query, utc } from '../../utils/db'
import { getUser } from '../../utils/auth'

const MAX_LEN = 200

export default async function handler(req, res) {
  if (req.method === 'POST') {
    let { type, name, path, locale } = req.body || {}
    if (!type || !name) return res.status(400).json({ error: 'type and name required' })

    // Keep values bounded
    // 'mcp' and 'skill' are recorded by the server; a visitor cannot fake them.
    if (!['page_view', 'click'].includes(type)) return res.status(400).json({ error: 'Unknown type' })
    name = String(name).slice(0, MAX_LEN)
    path = path ? String(path).slice(0, MAX_LEN) : null
    locale = locale ? String(locale).slice(0, 8) : null

    try {
      const user = await getUser(req)
      await insert('events', {
        user_id: user?.id ?? null,
        type, name, path, locale,
        created_at: utc(),
      })
      return res.status(200).json({ success: true })
    } catch (err) {
      console.error('Event log error:', err)
      return res.status(500).json({ error: 'Failed to log event' })
    }
  }

  if (req.method === 'GET') {
    try {

      const [totals, counts] = await Promise.all([
        query(`SELECT
            COALESCE(SUM(type = 'page_view'), 0) AS pageViews,
            COALESCE(SUM(type = 'click'), 0) AS clicks,
            COALESCE(SUM(type = 'click' AND name LIKE '%download-apk%'), 0) AS apkDownloads,
            COALESCE(SUM(type IN ('page_view', 'click') AND created_at >= ?), 0) AS last7d
          FROM events`, [utc(new Date(Date.now() - 7 * 864e5))]),
        query('SELECT type, name, COUNT(*) AS n FROM events GROUP BY type, name'),
      ])

      const topPages = {}
      const topClicks = {}
      const topBlog = {}
      for (const e of counts) {
        if (e.type === 'page_view') {
          const page = `${e.name.split(/[?#]/)[0].replace(/\/+$/, '')}/`
          topPages[page] = (topPages[page] || 0) + e.n
          // A specific blog post (not the /blog/ listing itself)
          if (e.name && e.name.startsWith('/blog/') && e.name.replace(/\/+$/, '').length > 5) {
            const slug = e.name.replace(/^\/blog\//, '').replace(/\/+$/, '')
            topBlog[slug] = (topBlog[slug] || 0) + e.n
          }
        } else if (e.type === 'click') {
          topClicks[e.name] = (topClicks[e.name] || 0) + e.n
        }
      }
      const top = (obj) => Object.entries(obj)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 15)
        .map(([name, count]) => ({ name, count }))

      return res.status(200).json({
        pageViews: Number(totals[0].pageViews),
        clicks: Number(totals[0].clicks),
        apkDownloads: Number(totals[0].apkDownloads),
        last7d: Number(totals[0].last7d),
        topPages: top(topPages),
        topClicks: top(topClicks),
        topBlog: top(topBlog),
      })
    } catch (err) {
      console.error('Event stats error:', err)
      return res.status(500).json({ error: 'Failed to fetch event stats' })
    }
  }

  res.setHeader('Allow', ['GET', 'POST'])
  res.status(405).json({ error: `Method ${req.method} not allowed` })
}
