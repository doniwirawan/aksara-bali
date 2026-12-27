// Contributor names and the public record of dictionary changes. Server-side only.
import { query } from './db'

export const NAME_ERROR = 'Nama tampilan 2–40 karakter, tanpa alamat email atau tautan'
export const NAME_TAKEN = 'Nama tampilan sudah dipakai'

// A usable name, null when left empty, undefined when not allowed.
export function cleanName(value) {
  const name = String(value ?? '').normalize('NFC').replace(/[\p{C}\s]+/gu, ' ').trim()
  if (!name) return null
  return name.length < 2 || name.length > 40 || /@|:\/\/|www\./i.test(name) ? undefined : name
}

const WORDS = 's.id, s.kind, s.indonesian, s.andap, s.singgih, s.sor, s.mider'

// Accepted additions and edits, oldest first: replayed in order over the
// printed dictionary by applyChanges() in utils/kamusChanges.js.
export function acceptedChanges() {
  return query(`
    SELECT ${WORDS}, s.target, COALESCE(u.display_name, NULLIF(s.contributor, '')) AS who
    FROM dictionary_suggestions s LEFT JOIN users u ON u.id = s.user_id
    WHERE s.status = 'accepted' AND s.kind IN ('add', 'edit') ORDER BY s.reviewed_at, s.id`)
}

// Accepted quiz words in the shape of QUIZ_WORDS.
export function acceptedQuizWords() {
  return query(`SELECT andap AS latin, indonesian AS meaning, category, difficulty FROM dictionary_suggestions
    WHERE status = 'accepted' AND kind = 'quiz' ORDER BY reviewed_at, id`)
}

// Emails and unreviewed text never leave through here.
export async function communityOverview() {
  const [people, recent, [counts]] = await Promise.all([
    query(`
      SELECT u.display_name AS name, u.role, COUNT(s.id) AS accepted
      FROM users u LEFT JOIN dictionary_suggestions s ON s.user_id = u.id AND s.status = 'accepted'
      WHERE u.display_name IS NOT NULL
      GROUP BY u.id, u.display_name, u.role, u.created_at
      ORDER BY accepted DESC, u.created_at LIMIT 200`),
    query(`
      SELECT ${WORDS}, s.reported_entry, s.reviewed_at, u.display_name AS name,
        NULLIF(s.contributor, '') AS guest, r.display_name AS reviewer
      FROM dictionary_suggestions s
      LEFT JOIN users u ON u.id = s.user_id LEFT JOIN users r ON r.id = s.reviewed_by
      WHERE s.status = 'accepted' ORDER BY s.reviewed_at DESC, s.id DESC LIMIT 50`),
    query(`SELECT COALESCE(SUM(status = 'accepted'), 0) AS accepted, COALESCE(SUM(status = 'pending'), 0) AS pending
      FROM dictionary_suggestions`),
  ])
  return {
    maintainers: people.filter(p => p.role === 'maintainer'),
    supporters: people.filter(p => p.role !== 'maintainer'),
    recent,
    accepted: Number(counts.accepted),
    pending: Number(counts.pending),
  }
}
