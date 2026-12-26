// Blog reads for the server-rendered pages.
import { one, query } from './db'

export function parseTags(value) {
  try {
    const tags = JSON.parse(value)
    return Array.isArray(tags) ? tags : []
  } catch {
    return []
  }
}

const CARD = 'slug, title, title_en, excerpt, excerpt_en, image_url, category, read_time, tags, created_at'
const withTags = (row) => ({ ...row, tags: parseTags(row.tags) })

export async function listPosts() {
  return (await query(`SELECT ${CARD} FROM blog_posts WHERE published = 1 ORDER BY created_at DESC`)).map(withTags)
}

export async function getPost(slug) {
  const row = await one('SELECT * FROM blog_posts WHERE slug = ? AND published = 1', [slug])
  return row && withTags(row)
}

// Same category first, then any other post.
export function relatedPosts(post) {
  return query(
    `SELECT ${CARD} FROM blog_posts WHERE published = 1 AND slug <> ?
     ORDER BY category = ? DESC, created_at DESC LIMIT 3`,
    [post.slug, post.category]
  )
}
