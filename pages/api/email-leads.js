// POST /api/email-leads — record an email captured by the download gate
// GET  /api/email-leads — list captured emails (admin only)

import { countApi } from '../../utils/apiUsage'
import { insert, query, utc } from '../../utils/db'
import { isAdmin } from '../../utils/auth'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export default async function handler(req, res) {
  countApi(req)
  if (req.method === 'POST') {
    let { email, source, locale, path } = req.body || {}
    email = String(email || '').trim().toLowerCase()
    if (!EMAIL_RE.test(email) || email.length > 200) {
      return res.status(400).json({ error: 'Invalid email' })
    }

    try {
      await insert('email_leads', {
        email,
        source: source ? String(source).slice(0, 60) : null,
        locale: locale ? String(locale).slice(0, 8) : null,
        path: path ? String(path).slice(0, 200) : null,
        created_at: utc(),
      })
      return res.status(200).json({ success: true })
    } catch (err) {
      console.error('Email lead error:', err)
      return res.status(500).json({ error: 'Failed to save email' })
    }
  }

  if (req.method === 'GET') {
    if (!await isAdmin(req)) return res.status(401).json({ error: 'Unauthorized' })
    try {
      const data = await query(
        'SELECT id, email, source, locale, path, created_at FROM email_leads ORDER BY created_at DESC LIMIT 5000'
      )
      return res.status(200).json(data)
    } catch (err) {
      console.error('Email lead list error:', err)
      return res.status(500).json({ error: 'Failed to fetch emails' })
    }
  }

  res.setHeader('Allow', ['GET', 'POST'])
  res.status(405).json({ error: `Method ${req.method} not allowed` })
}
