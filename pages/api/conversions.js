// POST /api/conversions — log a conversion event
// GET  /api/conversions — return usage stats

import { insert, one, utc } from '../../utils/db'
import { getUser } from '../../utils/auth'

export default async function handler(req, res) {
  if (req.method === 'POST') {
    const { inputText, outputLength, mode, locale } = req.body

    if (!inputText) {
      return res.status(400).json({ error: 'inputText required' })
    }

    try {
      const user = await getUser(req)
      await insert('conversions', {
        user_id: user?.id ?? null,
        input_length: inputText.length,
        output_length: outputLength || 0,
        mode: String(mode || 'latin_to_bali').slice(0, 40),
        locale: String(locale || 'id').slice(0, 8),
        created_at: utc(),
      })

      return res.status(200).json({ success: true })
    } catch (err) {
      console.error('Conversion log error:', err)
      return res.status(500).json({ error: 'Failed to log conversion' })
    }
  }

  if (req.method === 'GET') {
    try {
      // scope=me → only this user's conversions; default → community total
      const scopeMe = req.query.scope === 'me'
      const user = scopeMe ? await getUser(req) : null
      if (scopeMe && !user) return res.status(401).json({ error: 'Auth required' })

      const row = scopeMe
        ? await one('SELECT COUNT(*) AS total FROM conversions WHERE user_id = ?', [user.id])
        : await one('SELECT COUNT(*) AS total FROM conversions')

      return res.status(200).json({ total: row.total })
    } catch (err) {
      console.error('Stats error:', err)
      return res.status(500).json({ error: 'Failed to fetch stats' })
    }
  }

  res.setHeader('Allow', ['GET', 'POST'])
  res.status(405).json({ error: `Method ${req.method} not allowed` })
}
