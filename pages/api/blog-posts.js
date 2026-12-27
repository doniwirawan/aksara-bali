import { countApi } from '../../utils/apiUsage'
import { insert, one, pick, query, update, utc } from '../../utils/db'
import { parseTags } from '../../utils/blog'
import { isAdmin } from '../../utils/auth'

const FIELDS = [
  'slug', 'title', 'title_en', 'excerpt', 'excerpt_en', 'content', 'content_en', 'category', 'tags', 'image_url',
  'image_credit', 'image_credit_url', 'image_source_url', 'published', 'author', 'read_time',
]

// Tags are an array in the API and JSON text in the table.
const fromBody = (body) => {
  const row = pick(body, FIELDS)
  if (row.tags !== undefined) row.tags = JSON.stringify(row.tags || [])
  return row
}
const toPost = (row) => row && { ...row, tags: parseTags(row.tags) }

export default async function handler(req, res) {
  countApi(req)
  try {
    const admin = await isAdmin(req)

    // GET — public: published only; admin: everything. ?slug= returns that one post.
    if (req.method === 'GET') {
      if (req.query.slug) {
        const post = await one(`SELECT * FROM blog_posts WHERE slug = ? ${admin ? '' : 'AND published = 1'}`, [String(req.query.slug)])
        return post ? res.status(200).json(toPost(post)) : res.status(404).json({ error: 'Not found', code: 'notFound' })
      }
      const rows = await query(`SELECT * FROM blog_posts ${admin ? '' : 'WHERE published = 1'} ORDER BY updated_at DESC`)
      return res.status(200).json(rows.map(toPost))
    }

    if (!admin) return res.status(401).json({ error: 'Unauthorized' })

    if (req.method === 'POST') {
      const id = await insert('blog_posts', { ...fromBody(req.body), created_at: utc(), updated_at: utc() })
      return res.status(201).json(toPost(await one('SELECT * FROM blog_posts WHERE id = ?', [id])))
    }

    const id = Number(req.body?.id)
    if (!id && ['PUT', 'DELETE'].includes(req.method)) return res.status(400).json({ error: 'Missing id' })

    if (req.method === 'PUT') {
      await update('blog_posts', id, { ...fromBody(req.body), updated_at: utc() })
      return res.status(200).json(toPost(await one('SELECT * FROM blog_posts WHERE id = ?', [id])))
    }

    if (req.method === 'DELETE') {
      await query('DELETE FROM blog_posts WHERE id = ?', [id])
      return res.status(200).json({ success: true })
    }
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Slug sudah dipakai', code: 'slugTaken' })
    console.error('blog_posts error:', err)
    return res.status(500).json({ error: 'Database error' })
  }

  res.status(405).json({ error: 'Method not allowed' })
}
