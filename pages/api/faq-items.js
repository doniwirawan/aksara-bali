import { countApi } from '../../utils/apiUsage'
import { insert, one, pick, query, update, utc } from '../../utils/db'
import { isAdmin } from '../../utils/auth'

const FIELDS = [
  'category', 'question', 'answer', 'sort_order', 'published',
]

export default async function handler(req, res) {
  countApi(req)
  try {
    const admin = await isAdmin(req)

    // GET — public: published only; admin: everything
    if (req.method === 'GET') {
      const rows = await query(`SELECT * FROM faq_items ${admin ? '' : 'WHERE published = 1'} ORDER BY category, sort_order`)
      return res.status(200).json(rows)
    }

    if (!admin) return res.status(401).json({ error: 'Unauthorized' })

    if (req.method === 'POST') {
      const id = await insert('faq_items', { ...pick(req.body, FIELDS), created_at: utc() })
      return res.status(201).json(await one('SELECT * FROM faq_items WHERE id = ?', [id]))
    }

    const id = Number(req.body?.id)
    if (!id && ['PUT', 'DELETE'].includes(req.method)) return res.status(400).json({ error: 'Missing id' })

    if (req.method === 'PUT') {
      await update('faq_items', id, pick(req.body, FIELDS))
      return res.status(200).json(await one('SELECT * FROM faq_items WHERE id = ?', [id]))
    }

    if (req.method === 'DELETE') {
      await query('DELETE FROM faq_items WHERE id = ?', [id])
      return res.status(200).json({ success: true })
    }
  } catch (err) {
    console.error('faq_items error:', err)
    return res.status(500).json({ error: 'Database error' })
  }

  res.status(405).json({ error: 'Method not allowed' })
}
