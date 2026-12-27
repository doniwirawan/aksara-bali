// Public conversion API — Latin → Balinese script, or back with to=latin.
// Usage:
//   GET  /api/convert/?text=halo
//   POST /api/convert/  { "text": "halo" }
//   GET  /api/convert/?text=ᬳᬮᭀ&to=latin
// CORS-enabled so it can be called from a mobile/Flutter or web client.
import { countApi } from '../../utils/apiUsage'
import { convertBalineseToLatin, convertLatinToBalinese } from '../../utils/balineseConverter'

const MAX_LEN = 5000

export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') return res.status(204).end()

  countApi(req)
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', ['GET', 'POST', 'OPTIONS'])
    return res.status(405).json({ error: `Method ${req.method} not allowed` })
  }

  const { text, to } = (req.method === 'POST' ? req.body : req.query) || {}
  if (typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ error: 'Provide "text" via ?text= (GET) or JSON body { "text": "..." } (POST).' })
  }
  if (text.length > MAX_LEN) {
    return res.status(413).json({ error: `text too long (max ${MAX_LEN} characters)` })
  }

  try {
    const result = to === 'latin'
      ? { balinese: text, latin: convertBalineseToLatin(text) }
      : { latin: text, balinese: convertLatinToBalinese(text) }
    // Not on the CDN: calls it answers cannot be counted.
    res.setHeader('Cache-Control', 'private, max-age=86400')
    return res.status(200).json(result)
  } catch (err) {
    console.error('Convert error:', err)
    return res.status(500).json({ error: 'Conversion failed' })
  }
}
