// GET /api/skill/: counts the download, then hands over the zip.
import { insert, utc } from '../../utils/db'
import { allowAttempt, clientIp } from '../../utils/auth'

const BOT = /bot|crawl|spider|slurp|preview|monitor|facebookexternalhit/i

export default async function handler(req, res) {
  if (!['GET', 'HEAD'].includes(req.method)) return res.status(405).json({ error: 'Method not allowed' })
  res.setHeader('Cache-Control', 'no-store')
  try {
    // The same visitor counts once a day; only a hash of the address is kept, for that day.
    if (req.method === 'GET' && !BOT.test(req.headers['user-agent'] || '') && await allowAttempt('skill', clientIp(req), 1, 1440)) {
      await insert('events', { type: 'skill', name: 'zip', created_at: utc() })
    }
  } catch (err) {
    console.error('Skill download not recorded:', err.message) // the visitor still gets the file
  }
  res.redirect(302, '/skills/aksara-bali.zip')
}
