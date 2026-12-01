// "Como eu digo?": finds an English structure for a Portuguese sentence, offline.

export interface PhraseEntry {
  id: string
  /** Portuguese ways of saying it. */
  pt: string[]
  en: string
  structure: string
  explanationPt: string
  tag: string
}

export function normalizePt(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim()
}

const stop = new Set(['o', 'a', 'os', 'as', 'um', 'uma', 'de', 'do', 'da', 'dos', 'das', 'e', 'que', 'pra', 'para', 'por', 'favor', 'eu', 'me', 'mim', 'se', 'em', 'no', 'na', 'nos', 'nas', 'isso', 'esse', 'essa', 'este', 'esta', 'ai', 'la', 'tipo', 'ne', 'entao', 'com'])

/** Rough Portuguese stem: verb endings and plurals collapse (chegamos / chegar / chegou → cheg). */
export function stemPt(word: string): string {
  if (word.length <= 4) return word
  return word.replace(/(ssemos|ariamos|eriamos|iriamos|aremos|eremos|iremos|avamos|iamos|amos|emos|imos|ando|endo|indo|aram|eram|iram|ava|ado|ido|ada|ida|ar|er|ir|ou|eu|iu|ei|ou|es|as|os|s)$/, '').slice(0, 6)
}

function keyTokens(text: string): string[] {
  return normalizePt(text).split(' ').filter((t) => t && !stop.has(t)).map(stemPt)
}

/** Similarity 0..1 between two token lists (Dice coefficient). */
function dice(a: string[], b: string[]): number {
  if (!a.length || !b.length) return 0
  const pool = [...b]
  let hits = 0
  for (const t of a) {
    const i = pool.indexOf(t)
    if (i >= 0) { hits++; pool.splice(i, 1) }
  }
  return (2 * hits) / (a.length + b.length)
}

export interface PhraseMatch {
  entry: PhraseEntry
  score: number
}

/** Best structures for the query, most similar first. */
export function searchPhrases(entries: PhraseEntry[], query: string, limit = 5): PhraseMatch[] {
  const q = keyTokens(query)
  if (!q.length) return []
  const exact = normalizePt(query)
  return entries
    .map((entry) => {
      let score = 0
      for (const v of entry.pt) score = Math.max(score, normalizePt(v) === exact ? 1 : dice(q, keyTokens(v)))
      return { entry, score }
    })
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}

/** A match good enough to show as "the" answer. */
export const GOOD_MATCH = 0.66

export interface WordGloss {
  pt: string
  en: string[]
}

/** Builds a PT → EN index from the EN → PT dictionary (meanings split on , ; / and parentheses removed). */
export function reverseIndex(enToPt: Iterable<[string, string]>): Map<string, string[]> {
  const index = new Map<string, string[]>()
  for (const [en, pt] of enToPt) {
    for (const part of pt.replace(/\([^)]*\)/g, '').split(/[,;/]/)) {
      const words = normalizePt(part).split(' ').filter(Boolean)
      if (words.length !== 1 || words[0].length < 2) continue
      const key = words[0]
      const list = index.get(key) ?? []
      if (!list.includes(en)) list.push(en)
      index.set(key, list)
    }
  }
  return index
}

/** Word-by-word gloss of a Portuguese sentence; conjugated verbs match by stem (chegamos → arrive). */
export function glossPt(index: Map<string, string[]>, sentence: string): WordGloss[] {
  const byStem = new Map<string, string[]>()
  for (const [k, v] of index) {
    const s = stemPt(k)
    byStem.set(s, [...(byStem.get(s) ?? []), ...v.filter((x) => !(byStem.get(s) ?? []).includes(x))])
  }
  return normalizePt(sentence)
    .split(' ')
    .filter(Boolean)
    .map((w) => ({ pt: w, en: (index.get(w) ?? byStem.get(stemPt(w)) ?? []).slice(0, 3) }))
}

/** Google Translate link (opens outside the app and needs internet). */
export function googleTranslateUrl(text: string): string {
  return `https://translate.google.com/?sl=pt&tl=en&op=translate&text=${encodeURIComponent(text)}`
}
