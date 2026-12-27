// Counts REST calls from other programs, for the admin's AI and API page. Our own
// pages, crawlers and the MCP server (counted by itself) are left out. Stores the
// endpoint, and the account when a key was sent; never the text or the address.
import { insert, utc } from './db'
import { getUser } from './auth'

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit/i
const OWN = /^https:\/\/(www\.)?aksarabali\.org(\/|$)/

// Not awaited by callers: an answer never waits for, or fails on, counting.
export async function countApi(req) {
  try {
    // The MCP server runs these handlers without a URL.
    if (!req.url || req.method === 'OPTIONS' || BOT.test(req.headers['user-agent'] || '')) return
    if (req.headers['sec-fetch-site'] === 'same-origin' || OWN.test(req.headers.referer || '')) return
    const user = req.headers.authorization ? await getUser({ headers: req.headers }) : null
    const path = `${req.url.split('?')[0].replace(/\/+$/, '')}/`
    await insert('events', { user_id: user?.id ?? null, type: 'api', name: `${req.method} ${path}`.slice(0, 200), created_at: utc() })
  } catch (err) {
    console.error('API usage not recorded:', err.message)
  }
}
