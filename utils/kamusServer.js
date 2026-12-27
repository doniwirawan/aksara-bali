// The dictionary with accepted community changes applied. Server-side only.
import { createKamus } from '@aksara-bali/kamus'
import modern from '../public/data/kamus-bali.json'
import kuno from '../public/data/kamus-bali-kuno.json'
import { acceptedChanges } from './community'
import { applyChanges } from './kamusChanges'

const oldBalinese = { ...createKamus(kuno.entries, { fields: ['k', 'i'] }), source: kuno.source }
let cached
let madeAt = 0

export async function getKamus(which) {
  if (which === 'kuno') return oldBalinese
  if (Date.now() - madeAt > 60000) {
    // Without the database the printed dictionary still answers.
    const changes = await acceptedChanges().catch(() => [])
    cached = { ...createKamus(applyChanges(modern.entries, changes)), source: modern.source }
    madeAt = Date.now()
  }
  return cached
}
