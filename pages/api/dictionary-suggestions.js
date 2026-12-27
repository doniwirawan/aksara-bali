import { insert, one, pick, query, update, utc } from '../../utils/db'
import { WORD_FIELDS, checkSuggestion, clean, isReport } from '../../utils/suggestion'
import { countApi } from '../../utils/apiUsage'
import { apiError } from '../../utils/errors'
import { allowAttempt, canReview, clientIp, getUser } from '../../utils/auth'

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
  const kind = ['flag', 'edit', 'quiz', 'script'].includes(body.kind) ? body.kind : 'add'
  const target = kind === 'edit' ? cleanTarget(body.target) : null
  const { error, fields } = checkSuggestion(kind, body)
  if (error) return res.status(400).json(apiError(error))
  if (kind === 'edit' && !target) return res.status(400).json(apiError('invalid'))
  // Honeypot: real users never fill this.
  if (clean(body.website)) return res.status(200).json({ ok: true })
  if (!await allowAttempt('suggest', clientIp(req), 40, 60)) return res.status(429).json(apiError('rate'))

  const user = await getUser(req)
  await insert('dictionary_suggestions', {
    kind, ...fields, target,
    user_id: user?.id ?? null,
    contributor: user ? '' : clean(body.contributor, 80),
    reported_entry: clean(body.reportedEntry, 300),
    created_at: utc(),
  })
  return res.status(201).json({ ok: true })
}

// Anyone may add a word or quiz word, edit an entry, flag one or report converted text. Maintainers and admins
// review; an accepted add, edit or quiz word is live at once.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  countApi(req)
  try {
    if (req.method === 'POST') return await suggest(req, res)

    const user = await getUser(req)
    if (!canReview(user)) return res.status(401).json(apiError('auth'))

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
        return res.status(400).json(apiError('invalid'))
      }
      const row = await one('SELECT * FROM dictionary_suggestions WHERE id = ?', [Number(id)])
      if (!row) return res.status(404).json(apiError('notFound'))
      // A second pair of eyes; the admin may be the only one there is.
      if (row.user_id === user.id && !user.admin) {
        return res.status(403).json(apiError('ownSuggestion'))
      }
      // Reviewers may correct the text while accepting it; the note stays the contributor's.
      const { note, ...changes } = pick(req.body, WORD_FIELDS)
      let corrected = {}
      if (Object.keys(changes).length && !isReport(row.kind)) {
        // Later edits refer to an accepted entry by its text, so that must not change.
        if (row.status !== 'pending' || status !== 'accepted') return res.status(400).json(apiError('invalid'))
        const { error, fields } = checkSuggestion(row.kind, { ...row, ...changes })
        if (error) return res.status(400).json(apiError(error))
        corrected = fields
      }
      const pending = status === 'pending'
      await update('dictionary_suggestions', Number(id), {
        ...corrected, status, reviewed_by: pending ? null : user.id, reviewed_at: pending ? null : utc(),
      })
      return res.status(200).json({ ok: true })
    }
  } catch (err) {
    console.error('dictionary-suggestions error:', err)
    return res.status(500).json(apiError('server'))
  }

  res.status(405).json({ error: 'Method not allowed' })
}
