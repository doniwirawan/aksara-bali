// Public dictionary search, community changes included.
//   GET /api/dictionary/?q=rumah            Indonesian or Balinese, best matches first
//   GET /api/dictionary/?q=rumah&limit=5    1 to 100, default 20
//   GET /api/dictionary/?q=air&which=kuno   Old Balinese
import { countApi } from '../../utils/apiUsage'
import { getKamus } from '../../utils/kamusServer'
import { convertLatinToBalinese } from '../../utils/balineseConverter'

const word = (latin) => (latin ? { latin, script: convertLatinToBalinese(latin) } : null)

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })

  countApi(req)
  const q = String(req.query.q || '').trim().slice(0, 100)
  if (q.length < 2) return res.status(400).json({ error: 'Provide "q" with at least 2 characters.' })
  const limit = Math.min(Math.max(Math.trunc(Number(req.query.limit)) || 20, 1), 100)
  const which = req.query.which === 'kuno' ? 'kuno' : 'modern'

  try {
    const kamus = await getKamus(which)
    const results = kamus.search(q, { limit }).map(e => which === 'kuno'
      ? { indonesian: e.i, old_balinese: word(e.k) }
      : { indonesian: e.i, andap: word(e.a), alus_singgih: word(e.s), alus_sor: word(e.o), mider: word(e.m) })
    res.setHeader('Cache-Control', 'private, max-age=60')
    return res.status(200).json({ query: q, count: results.length, source: kamus.source, results })
  } catch (err) {
    console.error('Dictionary search error:', err)
    return res.status(500).json({ error: 'Search failed' })
  }
}
