import { query } from '../../utils/db'
import { getUser } from '../../utils/auth'
import { cleanName } from '../../utils/community'
import { apiError } from '../../utils/errors'
import { countApi } from '../../utils/apiUsage'

export default async function handler(req, res) {
  countApi(req)
  try {
    const user = await getUser(req)
    // An API key may list accounts; changing them takes a signed-in admin.
    if (!user?.admin || (user.viaKey && req.method !== 'GET')) return res.status(401).json({ error: 'Unauthorized' })

    if (req.method === 'GET') {
      return res.status(200).json(await query(`
        SELECT id, email, display_name, role, maintainer_reason, maintainer_applied_at, created_at, last_sign_in_at, email_confirmed_at,
          (SELECT COUNT(*) FROM conversions c WHERE c.user_id = u.id) AS conversions,
          (SELECT COUNT(*) FROM quiz_results q WHERE q.user_id = u.id) AS quizzes,
          (SELECT COUNT(*) FROM writing_checks w WHERE w.user_id = u.id) AS writings
        FROM users u ORDER BY created_at DESC LIMIT 1000`))
    }

    // Sets or clears the public name.
    if (req.method === 'PUT' && req.body?.id && 'displayName' in req.body) {
      const name = cleanName(req.body.displayName)
      if (name === undefined) return res.status(400).json(apiError('badName'))
      await query('UPDATE users SET display_name = ? WHERE id = ?', [name, String(req.body.id)])
      return res.status(200).json({ success: true })
    }

    // Grants or removes the maintainer role; either way the application is settled.
    if (req.method === 'PUT') {
      const { id, role } = req.body || {}
      if (!id || !['supporter', 'maintainer'].includes(role)) return res.status(400).json({ error: 'Missing id or invalid role' })
      await query('UPDATE users SET role = ?, maintainer_applied_at = NULL WHERE id = ?', [role, String(id)])
      return res.status(200).json({ success: true })
    }

    if (req.method === 'DELETE') {
      const { id } = req.body
      if (!id) return res.status(400).json({ error: 'Missing id' })
      await query('DELETE FROM users WHERE id = ?', [String(id)])
      return res.status(200).json({ success: true })
    }
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json(apiError('nameTaken'))
    console.error('Admin users error:', err)
    return res.status(500).json({ error: 'Database error' })
  }

  res.status(405).json({ error: 'Method not allowed' })
}
