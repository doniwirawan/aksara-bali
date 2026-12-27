// The signed-in contributor's own profile.
// GET     their suggestions and what became of them
// PATCH   { id, ...words }  edits one that is still waiting
// DELETE  { id }  withdraws one that is still waiting
// PUT     { displayName, maintainer?, reason? }  sets the public name; may apply as maintainer
import { one, pick, query, update, utc } from '../../utils/db'
import { getUser, publicUser } from '../../utils/auth'
import { cleanName } from '../../utils/community'
import { WORD_FIELDS, checkSuggestion } from '../../utils/suggestion'
import { countApi } from '../../utils/apiUsage'
import { apiError } from '../../utils/errors'

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  countApi(req)
  try {
    const user = await getUser(req)
    if (!user) return res.status(401).json(apiError('auth'))

    if (req.method === 'GET') {
      return res.status(200).json(await query(`
        SELECT id, kind, indonesian, andap, singgih, sor, mider, note, category, difficulty, status, created_at FROM dictionary_suggestions
        WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`, [user.id]))
    }

    if (req.method === 'PATCH' || req.method === 'DELETE') {
      // Repeated in each statement, so a review that lands in between wins.
      const own = "id = ? AND user_id = ? AND status = 'pending'"
      const key = [Number(req.body?.id) || 0, user.id]
      const row = await one(`SELECT * FROM dictionary_suggestions WHERE ${own}`, key)
      if (!row) return res.status(404).json(apiError('notWaiting'))
      if (req.method === 'DELETE') {
        await query(`DELETE FROM dictionary_suggestions WHERE ${own}`, key)
        return res.status(200).json({ ok: true })
      }
      const { error, fields } = checkSuggestion(row.kind, { ...row, ...pick(req.body, WORD_FIELDS) })
      if (error) return res.status(400).json(apiError(error))
      const { affectedRows } = await query(
        `UPDATE dictionary_suggestions SET ${Object.keys(fields).map(() => '?? = ?').join(', ')} WHERE ${own}`, [...Object.entries(fields).flat(), ...key])
      return affectedRows ? res.status(200).json({ ok: true }) : res.status(404).json(apiError('notWaiting'))
    }

    if (req.method === 'PUT') {
      const name = cleanName(req.body?.displayName)
      if (name === undefined) return res.status(400).json(apiError('badName'))
      const fields = { display_name: name }
      if (req.body?.maintainer === true && !user.maintainer) {
        if (!name) return res.status(400).json(apiError('nameNeeded'))
        fields.maintainer_reason = String(req.body?.reason || '').trim().slice(0, 500)
        fields.maintainer_applied_at = utc()
      }
      await update('users', user.id, fields)
      return res.status(200).json({ user: publicUser(await one('SELECT * FROM users WHERE id = ?', [user.id])) })
    }
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json(apiError('nameTaken'))
    console.error('Contributor error:', err)
    return res.status(500).json(apiError('server'))
  }
  res.status(405).json({ error: 'Method not allowed' })
}
