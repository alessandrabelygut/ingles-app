// The learner's own word bank: words the built-in dictionary did not know, saved in "Minhas palavras".
// They are merged into the lexicon on the device, and can be exported so a later version of the app
// adds them to dictionary.json / verbs.json for good.
import { lookup, normalizeWord, type Lexicon, type VerbEntry } from './lexicon'

export interface LearnerWord {
  term: string
  lemma: string
  translationPt: string
  isVerb: boolean
  kind?: 'word' | 'expression'
  sentence?: string
}

/** A single word (no spaces), not a passage. */
function isSingle(w: LearnerWord): boolean {
  return w.kind !== 'expression' && !w.lemma.trim().includes(' ')
}

/** True when the built-in dictionary does not know this word (in any form). */
export function isNewWord(base: Lexicon, w: LearnerWord): boolean {
  return isSingle(w) && !lookup(base, w.lemma) && !lookup(base, w.term)
}

/** The saved words the built-in dictionary does not know yet. */
export function newWords<T extends LearnerWord>(base: Lexicon, words: T[]): T[] {
  return words.filter((w) => isNewWord(base, w))
}

/**
 * The built-in lexicon plus the learner's new words (with a translation), so they are recognised in
 * every sentence of the app. Built-in entries always win; the base lexicon is not changed.
 */
export function withLearnerWords(base: Lexicon, words: LearnerWord[]): Lexicon {
  const extra = newWords(base, words).filter((w) => w.translationPt.trim())
  if (extra.length === 0) return base
  const out: Lexicon = { words: { ...base.words }, verbs: new Map(base.verbs), irregular: base.irregular, learner: new Set(base.learner) }
  for (const w of extra) {
    const lemma = normalizeWord(w.lemma)
    if (!lemma) continue
    if (w.isVerb) out.verbs.set(lemma, { v: lemma, pt: w.translationPt.trim() })
    else out.words[lemma] = w.translationPt.trim()
    out.learner!.add(lemma)
  }
  return out
}

export interface NewWordsFile {
  app: 'ingles-app'
  kind: 'new-words'
  exportedAt: string
  /** Same shape as dictionary.json: word → Portuguese. */
  dictionary: Record<string, string>
  /** Same shape as verbs.json (regular verbs; irregular forms are added by hand). */
  verbs: VerbEntry[]
  /** Everything, with the sentence where each word was seen. */
  words: LearnerWord[]
}

/** File to send so the words go into the app's dictionary in the next version (or to move them to another device). */
export function newWordsFile(base: Lexicon, words: LearnerWord[], now = new Date()): NewWordsFile {
  const list = newWords(base, words).map((w) => ({ term: w.term, lemma: normalizeWord(w.lemma), translationPt: w.translationPt.trim(), isVerb: w.isVerb, ...(w.sentence ? { sentence: w.sentence } : {}) }))
  const sorted = [...list].sort((a, b) => a.lemma.localeCompare(b.lemma))
  return {
    app: 'ingles-app',
    kind: 'new-words',
    exportedAt: now.toISOString(),
    dictionary: Object.fromEntries(sorted.filter((w) => !w.isVerb && w.translationPt).map((w) => [w.lemma, w.translationPt])),
    verbs: sorted.filter((w) => w.isVerb && w.translationPt).map((w) => ({ v: w.lemma, pt: w.translationPt })),
    words: sorted,
  }
}

/** Reads a file made by `newWordsFile`. Throws a Portuguese message when it is not one. */
export function parseNewWordsFile(data: unknown): LearnerWord[] {
  const f = data as Partial<NewWordsFile> | null
  if (!f || f.app !== 'ingles-app' || f.kind !== 'new-words' || !Array.isArray(f.words)) throw new Error('Este arquivo não é uma lista de palavras novas do app.')
  return f.words
    .filter((w): w is LearnerWord => !!w && typeof w.lemma === 'string' && typeof w.term === 'string' && w.lemma.trim() !== '')
    .map((w) => ({ term: w.term, lemma: w.lemma, translationPt: typeof w.translationPt === 'string' ? w.translationPt : '', isVerb: Boolean(w.isVerb), ...(typeof w.sentence === 'string' ? { sentence: w.sentence } : {}) }))
}

/**
 * For the maintainer: adds the words of an exported list to dictionary.json / verbs.json (sorted).
 * Words the dictionary already knows, or without a translation, are skipped.
 */
export function mergeIntoContent(dictionary: Record<string, string>, verbs: VerbEntry[], words: LearnerWord[], base: Lexicon) {
  const dict = { ...dictionary }
  const verbList = [...verbs]
  const added: string[] = []
  const skipped: string[] = []
  for (const w of words) {
    const lemma = normalizeWord(w.lemma)
    const pt = w.translationPt.trim()
    if (!lemma || !pt || lemma.includes(' ') || lookup(base, lemma) || added.includes(lemma)) {
      skipped.push(w.lemma)
      continue
    }
    if (w.isVerb) verbList.push({ v: lemma, pt })
    else dict[lemma] = pt
    added.push(lemma)
  }
  return {
    dictionary: Object.fromEntries(Object.entries(dict).sort(([a], [b]) => a.localeCompare(b))),
    verbs: verbList.sort((a, b) => a.v.localeCompare(b.v)),
    added,
    skipped,
  }
}
