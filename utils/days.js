// Daily counts for ActivityChart. Server-side.

// ?tz= in minutes ahead of UTC; Bali (UTC+8) when absent.
export const minutesAhead = (req) => Math.min(Math.max(Math.trunc(Number(req.query.tz ?? 480)) || 0, -720), 840)

// series = { key: [{ day: '2026-12-27', n }] }; returns 30 days, oldest first, gaps as 0.
export function lastDays(tz, series) {
  const byDay = {}
  for (const [key, rows] of Object.entries(series)) for (const { day, n } of rows) (byDay[day] ??= {})[key] = n
  const none = Object.fromEntries(Object.keys(series).map(key => [key, 0]))
  return Array.from({ length: 30 }, (_, i) => {
    const day = new Date(Date.now() + tz * 6e4 - (29 - i) * 864e5).toISOString().slice(0, 10)
    return { day, ...none, ...byDay[day] }
  })
}
