// GET /api/quiz-words: accepted community quiz words, added to the built-in list by the quiz.
import { acceptedQuizWords } from '../../utils/community'

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  try {
    const words = await acceptedQuizWords()
    res.setHeader('Cache-Control', 'public, max-age=60')
    return res.status(200).json(words)
  } catch (err) {
    console.error('quiz-words error:', err)
    return res.status(500).json({ error: 'Database error' })
  }
}
