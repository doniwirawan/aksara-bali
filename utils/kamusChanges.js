// Community changes on top of the printed dictionary (public/data/kamus-bali.json).
export const entryKey = (e) => JSON.stringify([e.i, e.a, e.s, e.o, e.m].map(v => v || ''))

// Replays accepted changes in order. An edit whose entry no longer exists
// (its base was reverted) is skipped.
export function applyChanges(entries, changes) {
  const out = [...entries]
  const at = new Map(out.map((e, i) => [entryKey(e), i]))
  for (const c of changes) {
    const entry = {
      i: c.indonesian, a: c.andap || '', s: c.singgih || '', o: c.sor || '', m: c.mider || '',
      src: c.kind === 'edit' ? 'suntingan' : 'kontributor', by: c.who || '',
    }
    if (c.kind === 'edit') {
      const i = at.get(c.target)
      if (i === undefined) continue
      at.delete(c.target)
      out[i] = entry
      at.set(entryKey(entry), i)
    } else {
      at.set(entryKey(entry), out.push(entry) - 1)
    }
  }
  return out
}
