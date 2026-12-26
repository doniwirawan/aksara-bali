// POST /api/writing-checks — log a handwriting check result
// GET  /api/writing-checks — get aggregate stats

import { insert, query, utc } from '../../utils/db'
import { getUser } from '../../utils/auth'

export default async function handler(req, res) {
  if (req.method === 'POST') {
    const { wordLatin, score, precisionPct, recallPct, passed } = req.body

    if (!wordLatin || score === undefined || passed === undefined) {
      return res.status(400).json({ error: 'wordLatin, score, and passed are required' })
    }

    try {
      const user = await getUser(req)
      await insert('writing_checks', {
        user_id: user?.id ?? null,
        word_latin: String(wordLatin).slice(0, 200),
        score,
        precision_pct: precisionPct ?? null,
        recall_pct: recallPct ?? null,
        passed: !!passed,
        created_at: utc(),
      })

      return res.status(200).json({ success: true })
    } catch (err) {
      console.error('Writing check log error:', err)
      return res.status(500).json({ error: 'Failed to log writing check' })
    }
  }

  if (req.method === 'GET') {
    try {
      // scope=me → only this user's checks; default → community aggregate
      const scopeMe = req.query.scope === 'me'
      const user = scopeMe ? await getUser(req) : null
      if (scopeMe && !user) return res.status(401).json({ error: 'Auth required' })

      const data = await query(
        `SELECT score, passed, word_latin FROM writing_checks
         ${scopeMe ? 'WHERE user_id = ?' : ''} ORDER BY created_at DESC LIMIT 100`,
        scopeMe ? [user.id] : []
      )


      const total = data.length
      const passed = data.filter(r => r.passed).length
      const avgScore = total > 0
        ? Math.round(data.reduce((s, r) => s + r.score, 0) / total)
        : 0

      return res.status(200).json({ total, passed, avgScore })
    } catch (err) {
      console.error('Writing stats error:', err)
      return res.status(500).json({ error: 'Failed to fetch writing stats' })
    }
  }

  res.setHeader('Allow', ['GET', 'POST'])
  res.status(405).json({ error: `Method ${req.method} not allowed` })
}
