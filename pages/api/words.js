// Public practice-words API — sourced from MySQL (practice_words),
// with the bundled QUIZ_WORDS list as an offline fallback,
// plus quiz words contributed by the community.
//   GET /api/words/                  → all words
//   GET /api/words/?difficulty=easy  → filter by easy | medium | hard
// CORS-enabled for mobile/Flutter or web clients.
import { countApi } from '../../utils/apiUsage'
import { query } from '../../utils/db'
import { acceptedQuizWords } from '../../utils/community'
import { convertLatinToBalinese, QUIZ_WORDS } from '../../utils/balineseConverter'

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS')
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET', 'OPTIONS'])
    return res.status(405).json({ error: `Method ${req.method} not allowed` })
  }

  countApi(req)
  const { difficulty } = req.query
  let words = null
  let source = 'database'

  try {
    const data = await query(
      `SELECT latin, meaning, category, difficulty FROM practice_words
       ${difficulty ? 'WHERE difficulty = ?' : ''} ORDER BY sort_order`,
      difficulty ? [String(difficulty)] : []
    )
    if (data.length) words = data
  } catch (_) { /* fall back below */ }

  if (!words) {
    source = 'bundled'
    words = QUIZ_WORDS.filter(w => !difficulty || w.difficulty === difficulty)
  }

  const extra = await acceptedQuizWords().catch(() => [])
  words = [...words, ...extra.filter(w => !difficulty || w.difficulty === difficulty)]

  const out = words.map(w => ({ ...w, balinese: convertLatinToBalinese(w.latin) }))
  res.setHeader('Cache-Control', 'private, max-age=300')
  return res.status(200).json({ count: out.length, source, words: out })
}
