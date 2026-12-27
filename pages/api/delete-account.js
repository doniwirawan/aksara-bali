// DELETE /api/delete-account — a logged-in user deletes their OWN account.
import { query } from '../../utils/db'
import { endSession, getSessionUser } from '../../utils/auth'

export default async function handler(req, res) {
  if (req.method !== 'DELETE' && req.method !== 'POST') {
    res.setHeader('Allow', ['DELETE', 'POST'])
    return res.status(405).json({ error: `Method ${req.method} not allowed` })
  }

  try {
    const user = await getSessionUser(req)
    if (!user) return res.status(401).json({ error: 'Auth required' })
    await endSession(req, res)
    // Foreign keys detach the user's logged activity, keeping anonymous totals intact.
    await query('DELETE FROM users WHERE id = ?', [user.id])
    return res.status(200).json({ success: true })
  } catch (err) {
    console.error('Delete account error:', err)
    return res.status(500).json({ error: 'Failed to delete account' })
  }
}
