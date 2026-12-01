// Multi-word expressions (phrasal verbs, fixed expressions, collocations) found inside a sentence.
import { lookup, normalizeWord, verbForms, type Lexicon, type Lookup, type VerbEntry } from './lexicon'

export interface ExpressionEntry {
  id: string
  /** Dictionary form: "carry out", "according to". */
  en: string
  kind: 'phrasal' | 'expression' | 'collocation'
  /** Phrasal verbs: the verb ("carry") and the particle(s) ("out", "up with"). */
  verb?: string
  particle?: string
  pt: string
  explanationPt: string
  /** Phrasal verbs: a natural complement for the tense sentences ("the mapping"). */
  c?: string
  examples: { en: string; pt: string }[]
  tag: string
}

export interface Token {
  /** The text as written, punctuation included. */
  raw: string
  /** Lower case, no punctuation. */
  norm: string
  /** Dictionary form when the lexicon knows the word, else `norm`. */
  lemma: string
  found: Lookup | null
}

export interface ExpressionMatch {
  entry: ExpressionEntry
  /** First and last token of the expression in the sentence (inclusive). */
  start: number
  end: number
}

/** Splits a sentence into tokens with their dictionary forms (same split as the tappable text). */
export function tokenize(lex: Lexicon, text: string): Token[] {
  const raws = text.split(/\s+/).filter(Boolean)
  return raws.map((raw, i) => {
    const found = lookup(lex, raw, raws[i - 1])
    const norm = normalizeWord(raw)
    return { raw, norm, lemma: found?.lemma ?? norm, found }
  })
}

/** How many words may sit between a verb and its particle ("pick you up", "set the chamber up"). */
const MAX_GAP = 3

function wordMatches(lex: Lexicon, tok: Token, word: string): boolean {
  if (tok.norm === word) return true
  const base = lookup(lex, word)?.lemma ?? word
  return tok.lemma === base && tok.found?.form !== 'contraction'
}

function matchAt(lex: Lexicon, tokens: Token[], i: number, e: ExpressionEntry): number | null {
  if (e.kind === 'phrasal' && e.verb && e.particle) {
    if (tokens[i].lemma !== e.verb || !tokens[i].found?.verb) return null
    const parts = e.particle.split(' ')
    for (let gap = 0; gap <= MAX_GAP; gap++) {
      const p = i + 1 + gap
      if (p + parts.length > tokens.length) break
      if (parts.every((w, k) => tokens[p + k].norm === w)) {
        // A word between verb and particle must not end the clause ("We left. Out…").
        const between = tokens.slice(i, p)
        if (between.some((t) => /[.!?;]$/.test(t.raw))) return null
        return p + parts.length - 1
      }
    }
    return null
  }
  const words = e.en.toLowerCase().split(' ')
  if (i + words.length > tokens.length) return null
  return words.every((w, k) => wordMatches(lex, tokens[i + k], w)) ? i + words.length - 1 : null
}

/** Every expression of the bank found in the sentence. */
export function findExpressions(lex: Lexicon, entries: ExpressionEntry[], tokens: Token[]): ExpressionMatch[] {
  const out: ExpressionMatch[] = []
  for (let i = 0; i < tokens.length; i++) {
    for (const entry of entries) {
      const end = matchAt(lex, tokens, i, entry)
      if (end !== null) out.push({ entry, start: i, end })
    }
  }
  // Longer expressions first: "run out of" before "run out".
  return out.sort((a, b) => b.end - b.start - (a.end - a.start) || a.start - b.start)
}

/** Expressions that include the tapped word. */
export function expressionsAt(matches: ExpressionMatch[], index: number): ExpressionMatch[] {
  return matches.filter((m) => m.start <= index && index <= m.end)
}

/**
 * The expression that best explains a selected passage: one that lies inside the selection
 * ("carried out by" → carry out), else one that covers the selection.
 */
export function expressionForSelection(matches: ExpressionMatch[], start: number, end: number): ExpressionMatch | null {
  const inside = matches.filter((m) => m.start >= start && m.end <= end)
  if (inside.length) return inside[0]
  const covering = matches.filter((m) => m.start <= start && m.end >= end)
  return covering[0] ?? null
}

/** The selected passage as text, without the punctuation around it. */
export function passageText(tokens: Token[], start: number, end: number): string {
  return tokens
    .slice(start, end + 1)
    .map((t) => t.raw)
    .join(' ')
    .replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g, '')
}

/**
 * Notes about how the expression is used in this sentence: passive voice (was carried out by)
 * and the object between verb and particle (pick you up).
 */
export function usageNotes(tokens: Token[], m: ExpressionMatch): string[] {
  const notes: string[] = []
  const e = m.entry
  if (e.kind !== 'phrasal') return notes
  const verb = tokens[m.start]
  const prev = tokens[m.start - 1]
  const next = tokens[m.end + 1]
  const isParticiple = verb.found?.form === 'pp' || verb.found?.form === 'pastpp'
  const beBefore = prev && ['be', 'get'].includes(prev.lemma)
  if (isParticiple && (beBefore || next?.norm === 'by')) {
    const by = next?.norm === 'by' ? ' by' : ''
    const phrase = [prev && beBefore ? prev.norm : '', tokens.slice(m.start, m.end + 1).map((t) => t.norm).join(' ') + by].filter(Boolean).join(' ')
    notes.push(
      `Voz passiva: “${phrase}” = be + particípio (${verb.norm}) + ${e.particle}. O sujeito recebe a ação${by ? ' e “by” diz quem fez (por / pelo / pela)' : ''}.`,
    )
  }
  if (m.end - m.start > (e.particle?.split(' ').length ?? 0)) {
    const obj = tokens.slice(m.start + 1, m.end + 1 - (e.particle?.split(' ').length ?? 0)).map((t) => t.norm).join(' ')
    notes.push(`Aqui o objeto (“${obj}”) fica entre o verbo e a partícula: ${verb.norm} ${obj} ${e.particle}. Com pronomes (it, you, them) isso é obrigatório.`)
  }
  return notes
}

/** All forms of a phrasal verb: carry out / carried out / carries out / carrying out. */
export function phrasalForms(verb: VerbEntry, particle: string) {
  const f = verbForms(verb)
  const add = (form: string) => form.split('/').map((s) => `${s.trim()} ${particle}`).join(' / ')
  return { base: add(f.base), past: add(f.past), pp: add(f.pp), ing: add(f.ing), third: add(f.third), irregular: f.irregular }
}
