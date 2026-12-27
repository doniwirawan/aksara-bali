// GET /api/kamus-changes: accepted community changes to the dictionary (public).
import { countApi } from '../../utils/apiUsage'
import { acceptedChanges } from '../../utils/community'

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  countApi(req)
  try {
    const changes = await acceptedChanges()
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Cache-Control', 'public, max-age=60')
    return res.status(200).json(changes)
  } catch (err) {
    console.error('kamus-changes error:', err)
    return res.status(500).json({ error: 'Database error' })
  }
}
