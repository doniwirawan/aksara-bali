// GET /api/ai-stats/?tz=480: who uses the MCP server and the REST API, and how often the skill is
// downloaded. Admin only. tz = minutes ahead of UTC.
import { query, utc } from '../../utils/db'
import { isAdmin } from '../../utils/auth'
import { apiError } from '../../utils/errors'
import { lastDays, minutesAhead } from '../../utils/days'

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  try {
    if (!await isAdmin(req)) return res.status(401).json(apiError('auth'))
    const tz = minutesAhead(req)
    const month = utc(new Date(Date.now() - 30 * 864e5))
    const perDay = (type) => query(
      `SELECT DATE_FORMAT(created_at + INTERVAL ? MINUTE, '%Y-%m-%d') AS day, COUNT(*) AS n
       FROM events WHERE type = ? AND created_at > ? GROUP BY day`, [tz, type, utc(new Date(Date.now() - 31 * 864e5))])

    const [[mcp], [skill], [keys], tools, mcpDays, skillDays, [api], endpoints, apiDays] = await Promise.all([
      query(`SELECT COUNT(*) AS calls, COUNT(DISTINCT user_id) AS people,
          COUNT(CASE WHEN created_at > ? THEN 1 END) AS calls30, COUNT(DISTINCT CASE WHEN created_at > ? THEN user_id END) AS people30
        FROM events WHERE type = 'mcp'`, [month, month]),
      query("SELECT COUNT(*) AS downloads, COUNT(CASE WHEN created_at > ? THEN 1 END) AS downloads30 FROM events WHERE type = 'skill'", [month]),
      query('SELECT COUNT(DISTINCT user_id) AS people FROM api_keys'),
      query("SELECT name, COUNT(*) AS count FROM events WHERE type = 'mcp' GROUP BY name ORDER BY count DESC"),
      perDay('mcp'), perDay('skill'),
      query(`SELECT COUNT(*) AS calls, COUNT(CASE WHEN created_at > ? THEN 1 END) AS calls30,
          COUNT(user_id) AS keyed, COUNT(DISTINCT user_id) AS people
        FROM events WHERE type = 'api'`, [month]),
      query("SELECT name, COUNT(*) AS count FROM events WHERE type = 'api' GROUP BY name ORDER BY count DESC LIMIT 20"),
      perDay('api'),
    ])
    return res.status(200).json({ mcp, skill, api, keyHolders: keys.people, tools, endpoints, days: lastDays(tz, { mcp: mcpDays, skill: skillDays, api: apiDays }) })
  } catch (err) {
    console.error('AI stats error:', err)
    return res.status(500).json(apiError('server'))
  }
}
