// GET  /api/auth/me        who is signed in
// POST /api/auth/login     { email, password }
// POST /api/auth/register  { email, password, displayName?, maintainer?, reason? }
// POST /api/auth/logout
// POST /api/auth/forgot    { email }            mails a reset link
// POST /api/auth/reset     { token, password }
import { randomUUID } from 'node:crypto'
import { insert, one, query, setting, utc } from '../../../utils/db'
import {
  allowAttempt, checkPassword, clientIp, endSession, getUser, hashPassword, newToken, publicUser, sha256, startSession,
} from '../../../utils/auth'
import { cleanName, NAME_ERROR, NAME_TAKEN } from '../../../utils/community'
import { sendMail } from '../../../utils/mail'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const TOO_MANY = 'Terlalu banyak percobaan. Coba lagi dalam beberapa menit.'

const fail = (res, status, error) => res.status(status).json({ error })
const validPassword = (p) => p.length >= 6 && p.length <= 200

const actions = {
  async login(req, res, { email, password }) {
    const ip = clientIp(req)
    const allowed = await Promise.all([
      allowAttempt('login', `${email}|${ip}`, 10, 15),
      allowAttempt('login-ip', ip, 100, 15),
    ])
    if (allowed.includes(false)) return fail(res, 429, TOO_MANY)

    const user = await one('SELECT * FROM users WHERE email = ?', [email])
    if (!await checkPassword(password, user?.password_hash)) return fail(res, 401, 'Email atau password salah')
    await startSession(req, res, user.id)
    return res.status(200).json({ user: publicUser(user) })
  },

  async register(req, res, { email, password }) {
    if (!EMAIL_RE.test(email) || email.length > 200) return fail(res, 400, 'Email tidak valid')
    if (!validPassword(password)) return fail(res, 400, 'Password minimal 6 karakter')
    const name = cleanName(req.body?.displayName)
    if (name === undefined) return fail(res, 400, NAME_ERROR)
    const applying = req.body?.maintainer === true
    if (applying && !name) return fail(res, 400, 'Pengelola perlu nama tampilan')
    if (!await allowAttempt('register', clientIp(req), 10, 60)) return fail(res, 429, TOO_MANY)
    try {
      await insert('users', {
        id: randomUUID(), email, password_hash: await hashPassword(password), created_at: utc(),
        display_name: name,
        // An application only: an admin grants the role.
        maintainer_reason: applying ? String(req.body?.reason || '').trim().slice(0, 500) : null,
        maintainer_applied_at: applying ? utc() : null,
      })
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') return fail(res, 409, /display_name/.test(err.message) ? NAME_TAKEN : 'Email sudah terdaftar')
      throw err
    }
    return res.status(201).json({ ok: true })
  },

  async logout(req, res) {
    await endSession(req, res)
    return res.status(200).json({ ok: true })
  },

  async forgot(req, res, { email }) {
    const allowed = await Promise.all([
      allowAttempt('forgot', email, 3, 60),
      allowAttempt('forgot-ip', clientIp(req), 20, 60),
    ])
    if (allowed.includes(false)) return fail(res, 429, TOO_MANY)

    const user = await one('SELECT id, email FROM users WHERE email = ?', [email])
    if (user) {
      const token = newToken()
      await insert('password_resets', {
        token_hash: sha256(token), user_id: user.id, expires_at: utc(new Date(Date.now() + 36e5)),
      })
      // The token sits after "#" so it never reaches server logs or analytics.
      const link = `${setting('SITE_URL', 'https://aksarabali.org')}/auth/reset-password/#token=${token}`
      // Not awaited: the response must not reveal whether the account exists.
      sendMail({
        to: user.email,
        subject: 'Reset password Aksara Bali',
        text: `Klik tautan ini untuk membuat password baru (berlaku 1 jam):\n${link}\n\nAbaikan email ini jika Anda tidak memintanya.\n\nUse this link to set a new password (valid for 1 hour). Ignore this email if you did not ask for it.`,
      }).catch(err => console.error('Reset mail error:', err.message))
    }
    return res.status(200).json({ ok: true })
  },

  async reset(req, res, { password }) {
    if (!validPassword(password)) return fail(res, 400, 'Password minimal 6 karakter')
    if (!await allowAttempt('reset', clientIp(req), 20, 60)) return fail(res, 429, TOO_MANY)
    const row = await one('SELECT user_id FROM password_resets WHERE token_hash = ? AND expires_at > ?',
      [sha256(String(req.body?.token || '')), utc()])
    if (!row) return fail(res, 400, 'Tautan reset tidak valid atau sudah kedaluwarsa')

    // Opening the mailed link proves the address, so this also confirms it.
    await query('UPDATE users SET password_hash = ?, email_confirmed_at = COALESCE(email_confirmed_at, ?) WHERE id = ?',
      [await hashPassword(password), utc(), row.user_id])
    await query('DELETE FROM password_resets WHERE user_id = ?', [row.user_id])
    await query('DELETE FROM sessions WHERE user_id = ?', [row.user_id])
    return res.status(200).json({ ok: true })
  },
}

export default async function handler(req, res) {
  const { action } = req.query
  res.setHeader('Cache-Control', 'no-store')
  try {
    if (action === 'me' && req.method === 'GET') return res.status(200).json({ user: await getUser(req) })
    if (!Object.hasOwn(actions, action)) return fail(res, 404, 'Not found')
    if (req.method !== 'POST') return fail(res, 405, `Method ${req.method} not allowed`)
    return await actions[action](req, res, {
      email: String(req.body?.email || '').trim().toLowerCase(),
      password: String(req.body?.password || ''),
    })
  } catch (err) {
    console.error(`Auth ${action} error:`, err)
    return fail(res, 500, 'Terjadi kesalahan pada server')
  }
}
