// POST /api/quiz-results — save a quiz session result
// GET  /api/quiz-results — get leaderboard / aggregate stats

import { insert, query, utc } from '../../utils/db'
import { getUser } from '../../utils/auth'

export default async function handler(req, res) {
  if (req.method === 'POST') {
    const { score, total, accuracy, maxStreak, difficulty, timeSeconds } = req.body

    if (score === undefined || total === undefined) {
      return res.status(400).json({ error: 'score and total required' })
    }

    try {
      const user = await getUser(req)
      await insert('quiz_results', {
        user_id: user?.id ?? null,
        score,
        total,
        accuracy: accuracy || Math.round((score / total) * 100),
        max_streak: maxStreak || 0,
        difficulty: String(difficulty || 'all').slice(0, 40),
        time_seconds: timeSeconds || null,
        created_at: utc(),
      })

      return res.status(200).json({ success: true })
    } catch (err) {
      console.error('Quiz result save error:', err)
      return res.status(500).json({ error: 'Failed to save quiz result' })
    }
  }

  if (req.method === 'GET') {
    try {
      // scope=me → only this user's sessions; default → community aggregate
      const scopeMe = req.query.scope === 'me'
      const user = scopeMe ? await getUser(req) : null
      if (scopeMe && !user) return res.status(401).json({ error: 'Auth required' })

      const where = scopeMe ? 'WHERE user_id = ?' : ''
      const args = scopeMe ? [user.id] : []
      const [[totals], recentSessions] = await Promise.all([
        query(`SELECT COUNT(*) AS n, COALESCE(ROUND(AVG(accuracy)), 0) AS accuracy, COALESCE(MAX(max_streak), 0) AS streak FROM quiz_results ${where}`, args),
        query(`SELECT score, total, accuracy, max_streak, difficulty, created_at FROM quiz_results ${where} ORDER BY id DESC LIMIT 10`, args),
      ])

      return res.status(200).json({
        totalSessions: totals.n,
        avgAccuracy: Number(totals.accuracy),
        bestStreak: totals.streak,
        recentSessions,
      })
    } catch (err) {
      console.error('Quiz stats error:', err)
      return res.status(500).json({ error: 'Failed to fetch quiz stats' })
    }
  }

  res.setHeader('Allow', ['GET', 'POST'])
  res.status(405).json({ error: `Method ${req.method} not allowed` })
}
