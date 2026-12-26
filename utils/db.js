// MySQL access. Server-side only.
//
// Settings come from environment variables, or from a KEY=VALUE file outside the
// web root (default ~/.aksarabali.env, override with AKSARA_ENV_FILE), so the
// database password never has to sit in the repo or a build.
import { readFileSync } from 'node:fs'
import { userInfo } from 'node:os'
import mysql from 'mysql2/promise'

function readEnvFile() {
  const values = {}
  try {
    // userInfo(), not homedir(): Hostinger runs the app with HOME set to the site folder.
    const file = process.env.AKSARA_ENV_FILE || `${userInfo().homedir}/.aksarabali.env`
    for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^([A-Z_]+)=(.*)$/)
      if (m) values[m[1]] = m[2].trim()
    }
  } catch { /* no file: environment variables only */ }
  return values
}

let settings
export function setting(name, fallback = '') {
  settings ??= readEnvFile()
  return process.env[name] || settings[name] || fallback
}

// DATETIME columns hold UTC; hand them out as ISO strings, and TINYINT(1) as booleans.
function typeCast(field, next) {
  if (field.type === 'DATETIME') {
    const v = field.string()
    return v === null ? null : `${v.replace(' ', 'T')}Z`
  }
  if (field.type === 'TINY' && field.length === 1) {
    const v = field.string()
    return v === null ? null : v === '1'
  }
  return next()
}

function pool() {
  // Kept on globalThis so dev reloads and separate route bundles share one pool.
  globalThis.__aksaraPool ??= mysql.createPool({
    host: setting('DB_HOST', '127.0.0.1'),
    port: Number(setting('DB_PORT', '3306')),
    user: setting('DB_USER'),
    password: setting('DB_PASSWORD'),
    database: setting('DB_NAME'),
    charset: 'utf8mb4_unicode_ci',
    connectionLimit: 10,
    // Without this an object passed as a value turns into SQL (`col` = ...).
    stringifyObjects: true,
    typeCast,
  })
  return globalThis.__aksaraPool
}

export async function query(sql, params = []) {
  const [rows] = await pool().query(sql, params)
  return rows
}

export async function one(sql, params) {
  return (await query(sql, params))[0] ?? null
}

// Column names must come from our own code, never straight from a request body.
export async function insert(table, row) {
  const cols = Object.keys(row)
  const result = await query(
    `INSERT INTO ?? (??) VALUES (${cols.map(() => '?').join(', ')})`,
    [table, cols, ...Object.values(row)]
  )
  return result.insertId
}

export async function update(table, id, fields) {
  const cols = Object.keys(fields)
  if (!cols.length) return
  await query(
    `UPDATE ?? SET ${cols.map(() => '?? = ?').join(', ')} WHERE id = ?`,
    [table, ...cols.flatMap(c => [c, fields[c]]), id]
  )
}

export function pick(source, allowed) {
  return Object.fromEntries(allowed.filter(k => source?.[k] !== undefined).map(k => [k, source[k]]))
}

export function utc(date = new Date()) {
  return date.toISOString().slice(0, 23).replace('T', ' ')
}
