// Text helpers for imported documents. Pure functions.

const WORD_RE = /[A-Za-z][A-Za-z'’-]*[A-Za-z]|[A-Za-z]/g

export function words(text: string): string[] {
  return (text.match(WORD_RE) ?? []).map((w) => w.replace(/’/g, "'"))
}

export interface TermCount {
  term: string
  count: number
}

/** Most frequent words, lower-cased, without common words, numbers or 1–2 letter tokens. */
export function frequentTerms(text: string, stopwords: Iterable<string>, limit = 50): TermCount[] {
  const stop = new Set(Array.from(stopwords, (s) => s.toLowerCase()))
  const counts = new Map<string, number>()
  for (const raw of words(text)) {
    const w = raw.toLowerCase().replace(/'s$/, '')
    if (w.length < 3 || stop.has(w)) continue
    counts.set(w, (counts.get(w) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([term, count]) => ({ term, count }))
    .sort((a, b) => b.count - a.count || a.term.localeCompare(b.term))
    .slice(0, limit)
}

/** The sentence around a character range (used as the card's original sentence). */
export function sentenceAround(text: string, start: number, end = start): string {
  const before = text.slice(0, start)
  const boundary = Math.max(before.lastIndexOf('. '), before.lastIndexOf('? '), before.lastIndexOf('! '), before.lastIndexOf('\n'))
  const from = boundary === -1 ? 0 : boundary + 1
  const rest = text.slice(end)
  const m = rest.search(/[.?!](\s|$)|\n/)
  const to = m === -1 ? text.length : end + m + 1
  return text.slice(from, to).replace(/\s+/g, ' ').trim()
}

/** First sentence that contains the term (case-insensitive, whole word). */
export function firstSentenceWith(text: string, term: string): string {
  const re = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i')
  const m = re.exec(text)
  return m ? sentenceAround(text, m.index, m.index + m[0].length) : ''
}

/** Light Markdown → plain text (headings, emphasis, links, code fences). */
export function stripMarkdown(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]{1,3}([^*_`~]+)[*_`~]{1,3}/g, '$1')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^>\s?/gm, '')
}

export function splitParagraphs(text: string): string[] {
  return text.split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean)
}
