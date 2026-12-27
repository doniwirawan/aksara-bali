// Checks the text of a suggestion, for sending, editing and correcting one.
import { DIFFICULTIES, QUIZ_CATEGORIES } from './quizCategories'

export const WORD_FIELDS = ['indonesian', 'andap', 'singgih', 'sor', 'mider', 'note', 'category', 'difficulty']

// Say that something is wrong without giving words for the dictionary: 'flag' is about an
// entry, 'script' about converted text (indonesian = input, andap = correct form if known).
export const isReport = (kind) => kind === 'flag' || kind === 'script'

export const clean = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

// Returns { fields } ready for the database, or { error } with a code from utils/errors.js.
export function checkSuggestion(kind, body) {
  const words = Object.fromEntries(['indonesian', 'andap', 'singgih', 'sor', 'mider'].map(k => [k, clean(body[k])]))
  const note = clean(body.note, 500)
  if (!words.indonesian) return { error: 'needIndonesian' }
  if (!isReport(kind) && !(words.andap || words.singgih || words.sor || words.mider)) return { error: 'needBalinese' }
  const quiz = kind === 'quiz'
  if (quiz && !(/^[\p{L}' -]{2,60}$/u.test(words.andap) && QUIZ_CATEGORIES.includes(body.category) && DIFFICULTIES.includes(body.difficulty))) {
    return { error: 'badQuizWord' }
  }
  // Reviewers need to know what is wrong, or why it changes.
  if (['edit', 'flag'].includes(kind) && !note) return { error: 'needNote' }
  return { fields: { ...words, note, category: quiz ? body.category : null, difficulty: quiz ? body.difficulty : null } }
}
