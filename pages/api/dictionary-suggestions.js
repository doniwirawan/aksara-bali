import { insert, query, update, utc } from '../../utils/db'
import { isAdmin } from '../../utils/auth'

const clean = (v, max = 120) =>
  typeof v === 'string' ? v.trim().slice(0, max) : ''

export default async function handler(req, res) {
  // Anyone may suggest a word or flag a wrong one; only admins can read or
  // moderate the queue.
  if (req.method === 'POST') {
    const kind = req.body?.kind === 'flag' ? 'flag' : 'add'
    const indonesian = clean(req.body?.indonesian)
    const andap = clean(req.body?.andap)
    const singgih = clean(req.body?.singgih)
    const sor = clean(req.body?.sor)
    const mider = clean(req.body?.mider)
    const note = clean(req.body?.note, 500)
    const contributor = clean(req.body?.contributor, 80)
    const reportedEntry = clean(req.body?.reportedEntry, 300)

    if (!indonesian) return res.status(400).json({ error: 'Missing Indonesian word' })
    if (kind === 'add' && !(andap || singgih || sor || mider)) {
      return res.status(400).json({ error: 'Provide at least one Balinese form' })
    }
    // A flag is only useful if it says what is wrong.
    if (kind === 'flag' && !note) {
      return res.status(400).json({ error: 'Describe what is wrong with the entry' })
    }
    // Honeypot: real users never fill this.
    if (clean(req.body?.website)) return res.status(200).json({ ok: true })

    await insert('dictionary_suggestions', {
      kind, indonesian, andap, singgih, sor, mider, note, contributor, reported_entry: reportedEntry, created_at: utc(),
    })
    return res.status(201).json({ ok: true })
  }

  if (!await isAdmin(req)) return res.status(401).json({ error: 'Unauthorized' })

  if (req.method === 'GET') {
    return res.status(200).json(await query('SELECT * FROM dictionary_suggestions ORDER BY created_at DESC'))
  }

  if (req.method === 'PUT') {
    const { id, status } = req.body || {}
    if (!id || !['pending', 'accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Missing id or invalid status' })
    }
    await update('dictionary_suggestions', Number(id), { status })
    return res.status(200).json({ ok: true })
  }

  res.status(405).json({ error: 'Method not allowed' })
}
