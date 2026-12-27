import { insert, one, query, update, utc } from '../../utils/db'
import { QUIZ_CATEGORIES, DIFFICULTIES } from '../../utils/quizCategories'
import { allowAttempt, canReview, clientIp, getUser } from '../../utils/auth'

const clean = (v, max = 200) =>
  typeof v === 'string' ? v.trim().slice(0, max) : ''

// An edit names its entry as JSON [i,a,s,o,m]; re-encode so it matches entryKey().
function cleanTarget(v) {
  try {
    const parts = JSON.parse(v)
    if (Array.isArray(parts) && parts.length === 5 && parts.every(p => typeof p === 'string') && v.length <= 2000) {
      return JSON.stringify(parts)
    }
  } catch { /* not JSON */ }
  return null
}

async function suggest(req, res) {
  const body = req.body || {}
  const kind = ['flag', 'edit', 'quiz'].includes(body.kind) ? body.kind : 'add'
  const words = {
    indonesian: clean(body.indonesian), andap: clean(body.andap), singgih: clean(body.singgih),
    sor: clean(body.sor), mider: clean(body.mider),
  }
  const note = clean(body.note, 500)
  const target = kind === 'edit' ? cleanTarget(body.target) : null

  if (!words.indonesian) return res.status(400).json({ error: 'Missing Indonesian word' })
  if (kind !== 'flag' && !(words.andap || words.singgih || words.sor || words.mider)) {
    return res.status(400).json({ error: 'Provide at least one Balinese form' })
  }
  if (kind === 'quiz' && !(/^[\p{L}' -]{2,60}$/u.test(words.andap) && QUIZ_CATEGORIES.includes(body.category) && DIFFICULTIES.includes(body.difficulty))) {
    return res.status(400).json({ error: 'Invalid quiz word, category or difficulty' })
  }
  // Reviewers need to know what is wrong, or why it changes.
  if (['edit', 'flag'].includes(kind) && !note) return res.status(400).json({ error: 'Describe what is wrong with the entry' })
  if (kind === 'edit' && !target) return res.status(400).json({ error: 'Missing entry to edit' })
  // Honeypot: real users never fill this.
  if (clean(body.website)) return res.status(200).json({ ok: true })
  if (!await allowAttempt('suggest', clientIp(req), 40, 60)) return res.status(429).json({ error: 'Too many suggestions' })

  const user = await getUser(req)
  await insert('dictionary_suggestions', {
    kind, ...words, note, target,
    category: kind === 'quiz' ? body.category : null,
    difficulty: kind === 'quiz' ? body.difficulty : null,
    user_id: user?.id ?? null,
    contributor: user ? '' : clean(body.contributor, 80),
    reported_entry: clean(body.reportedEntry, 300),
    created_at: utc(),
  })
  return res.status(201).json({ ok: true })
}

// Anyone may add a word or quiz word, edit an entry or flag one. Maintainers and admins
// review; an accepted add, edit or quiz word is live at once.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  try {
    if (req.method === 'POST') return await suggest(req, res)

    const user = await getUser(req)
    if (!canReview(user)) return res.status(401).json({ error: 'Unauthorized' })

    if (req.method === 'GET') {
      return res.status(200).json(await query(`
        SELECT s.id, s.kind, s.indonesian, s.andap, s.singgih, s.sor, s.mider, s.note, s.reported_entry, s.target, s.category, s.difficulty,
          s.status, s.created_at, s.reviewed_at, s.user_id = ? AS mine,
          COALESCE(u.display_name, NULLIF(s.contributor, '')) AS contributor, r.display_name AS reviewer
        FROM dictionary_suggestions s
        LEFT JOIN users u ON u.id = s.user_id LEFT JOIN users r ON r.id = s.reviewed_by
        ORDER BY s.status = 'pending' DESC, s.created_at DESC LIMIT 500`, [user.id]))
    }

    if (req.method === 'PUT') {
      const { id, status } = req.body || {}
      if (!id || !['pending', 'accepted', 'rejected'].includes(status)) {
        return res.status(400).json({ error: 'Missing id or invalid status' })
      }
      const row = await one('SELECT user_id FROM dictionary_suggestions WHERE id = ?', [Number(id)])
      if (!row) return res.status(404).json({ error: 'Not found' })
      // A second pair of eyes; the admin may be the only one there is.
      if (row.user_id === user.id && !user.admin) {
        return res.status(403).json({ error: 'Usulan sendiri harus ditinjau pengelola lain' })
      }
      const pending = status === 'pending'
      await update('dictionary_suggestions', Number(id), {
        status, reviewed_by: pending ? null : user.id, reviewed_at: pending ? null : utc(),
      })
      return res.status(200).json({ ok: true })
    }
  } catch (err) {
    console.error('dictionary-suggestions error:', err)
    return res.status(500).json({ error: 'Database error' })
  }

  res.status(405).json({ error: 'Method not allowed' })
}
