// The signed-in contributor's own profile.
// GET  their suggestions and what became of them
// PUT  { displayName, maintainer?, reason? }  sets the public name; may apply as maintainer
import { one, query, update, utc } from '../../utils/db'
import { getUser, publicUser } from '../../utils/auth'
import { cleanName } from '../../utils/community'
import { apiError } from '../../utils/errors'

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  try {
    const user = await getUser(req)
    if (!user) return res.status(401).json(apiError('auth'))

    if (req.method === 'GET') {
      return res.status(200).json(await query(`
        SELECT id, kind, indonesian, status, created_at FROM dictionary_suggestions
        WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`, [user.id]))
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
