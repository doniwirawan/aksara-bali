// GET /api/progress/?tz=480: the signed-in learner's own totals, last 30 days,
// recent quizzes and words worth writing again. tz = minutes ahead of UTC.
import { countApi } from '../../utils/apiUsage'
import { query, utc } from '../../utils/db'
import { getUser } from '../../utils/auth'
import { apiError } from '../../utils/errors'

export default async function handler(req, res) {
  countApi(req)
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  try {
    const user = await getUser(req)
    if (!user) return res.status(401).json(apiError('auth'))

    const tz = Math.min(Math.max(Math.trunc(Number(req.query.tz ?? 480)) || 0, -720), 840)
    const since = utc(new Date(Date.now() - 366 * 864e5))
    const perDay = (table) => query(
      `SELECT DATE_FORMAT(created_at + INTERVAL ? MINUTE, '%Y-%m-%d') AS day, COUNT(*) AS n
       FROM ${table} WHERE user_id = ? AND created_at > ? GROUP BY day`, [tz, user.id, since])

    const [[conversions], [quiz], [writing], quizzes, retry, ...days] = await Promise.all([
      query('SELECT COUNT(*) AS n FROM conversions WHERE user_id = ?', [user.id]),
      query('SELECT COUNT(*) AS n, ROUND(AVG(accuracy)) AS accuracy, MAX(max_streak) AS streak FROM quiz_results WHERE user_id = ?', [user.id]),
      query('SELECT COUNT(*) AS n, ROUND(AVG(score)) AS score FROM writing_checks WHERE user_id = ?', [user.id]),
      query('SELECT score, total, accuracy, difficulty, created_at FROM quiz_results WHERE user_id = ? ORDER BY id DESC LIMIT 5', [user.id]),
      // Words whose latest attempt did not pass.
      query(`SELECT w.word_latin AS word, w.score FROM writing_checks w
        JOIN (SELECT MAX(id) AS id FROM writing_checks WHERE user_id = ? GROUP BY word_latin) last ON last.id = w.id
        WHERE w.passed = 0 ORDER BY w.id DESC LIMIT 8`, [user.id]),
      perDay('quiz_results'), perDay('writing_checks'), perDay('conversions'),
    ])

    const byDay = {}
    ;['quiz', 'writing', 'conversions'].forEach((key, i) => {
      for (const { day, n } of days[i]) (byDay[day] ??= { quiz: 0, writing: 0, conversions: 0 })[key] = n
    })
    const dayKey = (ago) => new Date(Date.now() + tz * 6e4 - ago * 864e5).toISOString().slice(0, 10)
    // A streak still counts today if the last practice was yesterday.
    let streak = 0
    for (let ago = byDay[dayKey(0)] ? 0 : 1; byDay[dayKey(ago)]; ago++) streak++

    const num = (v) => (v === null ? null : Number(v))
    return res.status(200).json({
      dayStreak: streak,
      conversions: conversions.n,
      quiz: { sessions: quiz.n, accuracy: num(quiz.accuracy), bestStreak: num(quiz.streak) },
      writing: { checks: writing.n, score: num(writing.score) },
      days: Array.from({ length: 30 }, (_, i) => {
        const day = dayKey(29 - i)
        return { day, quiz: 0, writing: 0, conversions: 0, ...byDay[day] }
      }),
      quizzes, retry,
    })
  } catch (err) {
    console.error('Progress error:', err)
    return res.status(500).json(apiError('server'))
  }
}
