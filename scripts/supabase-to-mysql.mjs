// One-off copy of the old Supabase data. Reads Supabase, prints SQL, changes nothing there.
//   node scripts/supabase-to-mysql.mjs path/to/.env.local | mysql <database>
// Load mysql-schema.sql first. Rows already in MySQL (same id) are left alone.
import { readFileSync } from 'node:fs'
import mysql from 'mysql2'

const env = Object.fromEntries(readFileSync(process.argv[2] || '.env.local', 'utf8').split(/\r?\n/)
  .map(l => l.match(/^([A-Z_]+)=(.*)$/)).filter(Boolean)
  .map(m => [m[1], m[2].trim().replace(/^["']|["']$/g, '')]))
const base = env.NEXT_PUBLIC_SUPABASE_URL
const key = env.SUPABASE_SERVICE_ROLE_KEY
const headers = { apikey: key, Authorization: `Bearer ${key}` }
const OLD = 'aksarabali.doniwirawan.xyz'
const NEW = 'aksarabali.org'

async function get(path) {
  const res = await fetch(base + path, { headers })
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`)
  return res.json()
}

async function table(name) {
  const rows = []
  for (let offset = 0; ; offset += 1000) {
    const page = await get(`/rest/v1/${name}?select=*&order=id&limit=1000&offset=${offset}`)
    rows.push(...page)
    if (page.length < 1000) return rows
  }
}

const value = (col, v) => {
  if (Array.isArray(v)) return JSON.stringify(v)
  if (v && col.endsWith('_at')) return new Date(v).toISOString().slice(0, 23).replace('T', ' ')
  return v
}

function dump(name, rows) {
  for (let i = 0; i < rows.length; i += 200) {
    const chunk = rows.slice(i, i + 200)
    const cols = Object.keys(chunk[0])
    console.log(mysql.format('INSERT INTO ?? (??) VALUES ? ON DUPLICATE KEY UPDATE id = VALUES(id);',
      [name, cols, chunk.map(r => cols.map(c => value(c, r[c])))]))
  }
  console.error(name, rows.length)
}

console.log('SET NAMES utf8mb4;\nSTART TRANSACTION;')
const { users } = await get('/auth/v1/admin/users?per_page=1000')
dump('users', users.map(u => ({
  id: u.id, email: u.email.toLowerCase(), email_confirmed_at: u.email_confirmed_at,
  last_sign_in_at: u.last_sign_in_at, created_at: u.created_at,
})))
const names = ['conversions', 'quiz_results', 'writing_checks', 'events', 'email_leads', 'blog_posts',
  'faq_items', 'practice_words', 'dictionary_suggestions', 'dictionary_entries']
const all = await Promise.all(names.map(table))
names.forEach((name, i) => {
  const rows = name === 'blog_posts' ? JSON.parse(JSON.stringify(all[i]).replaceAll(OLD, NEW)) : all[i]
  if (rows.length) dump(name, rows)
})
console.log('COMMIT;')
