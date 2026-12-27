// Accounts and sessions on MySQL. Server-side only.
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { insert, one, query, utc } from './db'
import { isAdminEmail } from './admin'

const COOKIE = 'aksara_session'
const SESSION_DAYS = 30
export const API_KEY_PREFIX = 'aksb_'
const scryptAsync = promisify(scrypt)

export const sha256 = (v) => createHash('sha256').update(v).digest('hex')
export const newToken = () => randomBytes(32).toString('base64url')

export async function hashPassword(password) {
  const salt = randomBytes(16)
  const key = await scryptAsync(password, salt, 64)
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`
}

const DUMMY_HASH = `scrypt$${'0'.repeat(32)}$${'0'.repeat(128)}`

// Always does the hashing work, so a missing account takes as long as a wrong password.
export async function checkPassword(password, stored) {
  const [, salt, key] = (stored || DUMMY_HASH).split('$')
  const actual = await scryptAsync(password, Buffer.from(salt, 'hex'), 64)
  return timingSafeEqual(actual, Buffer.from(key, 'hex')) && !!stored
}

function setCookie(req, res, value, maxAge) {
  const local = /^(localhost|127\.0\.0\.1)(:|$)/.test(req.headers.host || '')
  res.setHeader('Set-Cookie',
    `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${local ? '' : '; Secure'}`)
}

export async function startSession(req, res, userId) {
  const token = newToken()
  await query('DELETE FROM sessions WHERE expires_at < ?', [utc()])
  await insert('sessions', {
    token_hash: sha256(token),
    user_id: userId,
    expires_at: utc(new Date(Date.now() + SESSION_DAYS * 864e5)),
  })
  await query('UPDATE users SET last_sign_in_at = ? WHERE id = ?', [utc(), userId])
  setCookie(req, res, token, SESSION_DAYS * 86400)
}

export async function endSession(req, res) {
  const token = req.cookies?.[COOKIE]
  if (token) await query('DELETE FROM sessions WHERE token_hash = ?', [sha256(token)])
  setCookie(req, res, '', 0)
}

// Admin needs a confirmed address: otherwise anyone could register the admin's.
export const publicUser = (u) => ({
  id: u.id,
  email: u.email,
  admin: !!u.email_confirmed_at && isAdminEmail(u.email),
  maintainer: u.role === 'maintainer',
  displayName: u.display_name,
  maintainerApplied: !!u.maintainer_applied_at,
  createdAt: u.created_at,
})

async function getKeyUser(key) {
  const hash = sha256(key)
  const row = await one('SELECT u.* FROM api_keys k JOIN users u ON u.id = k.user_id WHERE k.token_hash = ?', [hash])
  if (!row) return null
  await query('UPDATE api_keys SET last_used_at = ? WHERE token_hash = ? AND (last_used_at IS NULL OR last_used_at < ?)',
    [utc(), hash, utc(new Date(Date.now() - 6e4))])
  return { ...publicUser(row), viaKey: true }
}

// The user behind this request, or null: "Authorization: Bearer aksb_..." or the
// session cookie. A bad key is never replaced by the cookie.
export async function getUser(req) {
  const auth = req.headers?.authorization
  if (auth) {
    const key = auth.replace(/^Bearer\s+/i, '')
    return key.startsWith(API_KEY_PREFIX) ? getKeyUser(key) : null
  }
  const token = req.cookies?.[COOKIE]
  if (!token) return null
  const row = await one(
    `SELECT u.* FROM sessions s
     JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?`,
    [sha256(token), utc()]
  )
  return row && publicUser(row)
}

// For account changes a leaked key must not be able to make.
export async function getSessionUser(req) {
  const user = await getUser(req)
  return user?.viaKey ? null : user
}

export async function isAdmin(req) {
  return (await getUser(req))?.admin === true
}

// Maintainers and admins review contributions.
export const canReview = (user) => !!user && (user.admin || user.maintainer)

// The proxy appends the address it saw, so the last entry is the one we can trust.
export function clientIp(req) {
  return (req.headers['x-forwarded-for'] || '').split(',').pop().trim() || req.socket?.remoteAddress || ''
}

// Records an attempt; false once `max` were made within `minutes`.
export async function allowAttempt(kind, key, max, minutes) {
  const bucket = sha256(`${kind}:${key}`)
  await query('DELETE FROM auth_attempts WHERE created_at < ?', [utc(new Date(Date.now() - 864e5))])
  await insert('auth_attempts', { bucket, created_at: utc() })
  const { n } = await one('SELECT COUNT(*) AS n FROM auth_attempts WHERE bucket = ? AND created_at > ?',
    [bucket, utc(new Date(Date.now() - minutes * 6e4))])
  return n <= max
}
