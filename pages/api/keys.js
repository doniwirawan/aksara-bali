// Personal API keys. Browser session only: a key cannot make or remove keys.
// GET     your keys, never the secrets
// POST    { name }  makes one; the secret is in this response and nowhere else
// DELETE  { id }
import { insert, one, query, utc } from '../../utils/db'
import { API_KEY_PREFIX, getSessionUser, newToken, sha256 } from '../../utils/auth'
import { apiError } from '../../utils/errors'

const MAX_KEYS = 10

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  try {
    const user = await getSessionUser(req)
    if (!user) return res.status(401).json(apiError('auth'))

    if (req.method === 'GET') {
      return res.status(200).json(await query(
        'SELECT id, name, created_at, last_used_at FROM api_keys WHERE user_id = ? ORDER BY id DESC', [user.id]))
    }
    if (req.method === 'POST') {
      const name = String(req.body?.name || '').trim().slice(0, 60)
      if (!name) return res.status(400).json(apiError('keyName'))
      const { n } = await one('SELECT COUNT(*) AS n FROM api_keys WHERE user_id = ?', [user.id])
      if (n >= MAX_KEYS) return res.status(400).json(apiError('tooManyKeys'))
      const key = API_KEY_PREFIX + newToken()
      const id = await insert('api_keys', { user_id: user.id, name, token_hash: sha256(key), created_at: utc() })
      return res.status(201).json({ id, name, key })
    }
    if (req.method === 'DELETE') {
      await query('DELETE FROM api_keys WHERE id = ? AND user_id = ?', [Number(req.body?.id), user.id])
      return res.status(200).json({ success: true })
    }
  } catch (err) {
    console.error('API keys error:', err)
    return res.status(500).json(apiError('server'))
  }
  res.status(405).json({ error: 'Method not allowed' })
}
