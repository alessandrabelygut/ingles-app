// Fill-in-the-gap practice built from an imported episode, favouring the learner's saved words.
import type { GapExercise } from '../words/tenses'
import { lookup, normalizeWord, type Lexicon } from '../words/lexicon'

/**
 * Up to `count` gap exercises from the episode lines. Lines with a saved word come first (that word is blanked);
 * other lines blank their longest known non-stopword. Deterministic for the same input.
 */
export function episodePractice(lines: string[], lex: Lexicon, savedLemmas: Set<string>, stopwords: Set<string>, count = 8): GapExercise[] {
  const saved: GapExercise[] = []
  const other: GapExercise[] = []
  lines.forEach((line, i) => {
    const tokens = line.split(/\s+/)
    let best: { tok: string; score: number } | null = null
    tokens.forEach((tok, j) => {
      const w = normalizeWord(tok)
      if (w.length < 3 || /[^a-z']/.test(w) || stopwords.has(w)) return
      if (/^[A-Z]/.test(tok) && j > 0) return // names
      const found = lookup(lex, tok, tokens[j - 1])
      if (!found || found.form === 'contraction') return
      const score = (savedLemmas.has(found.lemma) || savedLemmas.has(w) ? 100 : 0) + w.length
      if (!best || score > best.score) best = { tok: w, score }
    })
    if (!best) return
    const { tok, score } = best as { tok: string; score: number }
    const re = new RegExp(`\\b${tok}\\b`, 'i')
    const m = line.match(re)
    if (!m) return
    const ex: GapExercise = { id: `ep-${i}`, tense: '', gapped: line.replace(re, '_____'), answer: m[0], hint: '', full: line }
    ;(score >= 100 ? saved : other).push(ex)
  })
  // Spread the non-saved picks over the whole episode.
  const step = Math.max(1, Math.floor(other.length / Math.max(1, count - saved.length)))
  const spread = other.filter((_, i) => i % step === 0)
  return [...saved, ...spread].slice(0, count)
}
