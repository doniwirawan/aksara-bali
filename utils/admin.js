// Centralized admin-email check. **Server-side only** — importing this from a
// component or page body inlines the admin address into the public JS bundle,
// which is what ADMIN_EMAIL exists to avoid. The browser gets a yes/no from
// /api/auth/me instead.
import { setting } from './db'

export function isAdminEmail(email) {
  const admins = setting('ADMIN_EMAIL').split(',').map(e => e.trim().toLowerCase()).filter(Boolean)
  return !!email && admins.includes(email.toLowerCase())
}
