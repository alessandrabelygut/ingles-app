import type { Exercise } from '../../content/types'

const CONTRACTIONS: [RegExp, string][] = [
  [/\bcan't\b/g, 'cannot'],
  [/\bwon't\b/g, 'will not'],
  [/\b(\w+)n't\b/g, '$1 not'],
  [/\bi'm\b/g, 'i am'],
  [/\b(\w+)'re\b/g, '$1 are'],
  [/\b(\w+)'ve\b/g, '$1 have'],
  [/\b(\w+)'ll\b/g, '$1 will'],
  [/\b(i|you|he|she|it|we|they)'d\b/g, '$1 would'],
]

/** Lower-case, unify apostrophes, expand contractions, drop end punctuation and extra spaces. */
export function normalize(text: string): string {
  let s = text
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
  for (const [re, rep] of CONTRACTIONS) s = s.replace(re, rep)
  return s.replace(/\s*[.!?]+$/g, '').replace(/\s+([,.!?])/g, '$1').trim()
}

export function acceptedAnswers(e: Exercise): string[] {
  const accept = 'accept' in e && e.accept ? e.accept : []
  return [e.answer, ...accept]
}

export function checkAnswer(e: Exercise, given: string): boolean {
  const g = normalize(given)
  if (!g) return false
  return acceptedAnswers(e).some((a) => normalize(a) === g)
}

/** Deterministic shuffle so blocks/options never appear in answer order by accident. */
export function shuffle<T>(items: T[], seed: string): T[] {
  let h = 2166136261
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0
    const j = h % (i + 1)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
