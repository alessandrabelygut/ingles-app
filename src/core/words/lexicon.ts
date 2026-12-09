// Offline EN→PT lexicon: word lookup with simple English morphology (no AI, no network).

export interface VerbEntry {
  /** Base form, e.g. "arrive". */
  v: string
  pt: string
  /** Irregular simple past (may hold two forms, "was / were"). Omitted for regular verbs. */
  past?: string
  /** Irregular past participle. Omitted for regular verbs. */
  pp?: string
  /** A natural complement for example sentences, e.g. "at the hotel". */
  c?: string
}

export type WordForm = 'base' | 'past' | 'pp' | 'pastpp' | 'ing' | 'third' | 'plural' | 'contraction'

export interface Lookup {
  /** The word as written in the sentence (lower case). */
  surface: string
  /** Dictionary form: "arrive" for "arrived". */
  lemma: string
  pt: string
  form: WordForm
  verb?: VerbEntry
}

export interface Lexicon {
  words: Record<string, string>
  verbs: Map<string, VerbEntry>
  /** Irregular past / participle form → verb base. */
  irregular: Map<string, { base: string; form: WordForm }>
  /** Lemmas the learner added herself ("Minhas palavras"), on top of the built-in dictionary. */
  learner?: Set<string>
}

export function buildLexicon(words: Record<string, string>, verbs: VerbEntry[]): Lexicon {
  const map = new Map(verbs.map((v) => [v.v, v]))
  const irregular = new Map<string, { base: string; form: WordForm }>()
  for (const v of verbs) {
    const past = (v.past ?? '').split('/').map((s) => s.trim()).filter(Boolean)
    const pp = (v.pp ?? '').split('/').map((s) => s.trim()).filter(Boolean)
    for (const p of past) irregular.set(p, { base: v.v, form: pp.includes(p) ? 'pastpp' : 'past' })
    for (const p of pp) if (!irregular.has(p)) irregular.set(p, { base: v.v, form: 'pp' })
  }
  return { words, verbs: map, irregular }
}

const contractions: Record<string, string> = {
  "don't": 'do not', "doesn't": 'does not', "didn't": 'did not', "can't": 'cannot', "couldn't": 'could not',
  "won't": 'will not', "wouldn't": 'would not', "shouldn't": 'should not', "isn't": 'is not', "aren't": 'are not',
  "wasn't": 'was not', "weren't": 'were not', "haven't": 'have not', "hasn't": 'has not', "hadn't": 'had not',
  "i'm": 'I am', "i've": 'I have', "i'll": 'I will', "i'd": 'I would / I had', "you're": 'you are', "we're": 'we are',
  "they're": 'they are', "it's": 'it is', "that's": 'that is', "there's": 'there is', "here's": 'here is',
  "let's": 'let us (vamos…)', "we'll": 'we will', "we've": 'we have', "it'll": 'it will', "she's": 'she is / she has',
  "he's": 'he is / he has', "mustn't": 'must not', "needn't": 'need not', "y'all": 'you all', "'ll": 'will', "'ve": 'have', "'re": 'are', "'m": 'am', "'d": 'would / had', "you've": 'you have', "you'll": 'you will', "they've": 'they have', "they'll": 'they will',
}

const beForms: Record<string, WordForm> = { am: 'base', is: 'third', are: 'base', was: 'past', were: 'past', been: 'pp', being: 'ing' }
const haveForms: Record<string, WordForm> = { has: 'third', had: 'pastpp', having: 'ing' }
const doForms: Record<string, WordForm> = { does: 'third', did: 'past', done: 'pp', doing: 'ing' }

export function normalizeWord(raw: string): string {
  const w = raw.toLowerCase().replace(/[’`]/g, "'").replace(/^[^a-z']+|[^a-z']+$/g, '')
  // Possessive "'s" (the hotel's) is dropped; contractions (it's) are kept.
  return w.endsWith("'s") && !(w in contractions) ? w.slice(0, -2) : w
}

function entry(lex: Lexicon, lemma: string): { pt: string; verb?: VerbEntry } | null {
  const verb = lex.verbs.get(lemma)
  const word = lex.words[lemma]
  if (verb && word && word !== verb.pt) return { pt: `${verb.pt}; ${word}`, verb }
  if (verb) return { pt: verb.pt, verb }
  if (word) return { pt: word }
  return null
}

/** Candidate base forms for a suffixed word, most likely first. */
function stems(w: string, suffix: string, extra: string[] = []): string[] {
  if (!w.endsWith(suffix) || w.length <= suffix.length + 1) return []
  const s = w.slice(0, -suffix.length)
  const out = [s, s + 'e', ...extra.map((x) => s + x)]
  if (/([b-df-hj-np-tv-z])\1$/.test(s)) out.push(s.slice(0, -1)) // stopped → stop
  if (s.endsWith('i')) out.push(s.slice(0, -1) + 'y') // tried → try
  return out
}

const auxBeforeParticiple = new Set(['have', 'has', 'had', "'ve", 'been', 'be', 'is', 'are', 'was', 'were', 'am', 'being', 'get', 'got'])

/**
 * Looks a word up, undoing common inflections (arrived → arrive, caught → catch, sensors → sensor).
 * `previous` (the word before it in the sentence) tells a past participle (has arrived) from a simple past (arrived).
 */
export function lookup(lex: Lexicon, raw: string, previous?: string): Lookup | null {
  const found = lookupWord(lex, raw)
  if (found?.form === 'pastpp') {
    const prev = previous ? normalizeWord(previous) : ''
    const isPp = auxBeforeParticiple.has(prev) || /n't$/.test(prev) && /^(have|has|had)/.test(prev)
    return { ...found, form: isPp ? 'pp' : 'past' }
  }
  return found
}

function lookupWord(lex: Lexicon, raw: string): Lookup | null {
  const w = normalizeWord(raw)
  if (!w) return null
  if (w in contractions) return { surface: w, lemma: contractions[w], pt: `forma curta de “${contractions[w]}”`, form: 'contraction' }
  if (w in beForms) return { surface: w, lemma: 'be', ...entry(lex, 'be')!, form: beForms[w] }
  if (w in haveForms) return { surface: w, lemma: 'have', ...entry(lex, 'have')!, form: haveForms[w] }
  if (w in doForms) return { surface: w, lemma: 'do', ...entry(lex, 'do')!, form: doForms[w] }

  const direct = entry(lex, w)
  if (direct && !lex.irregular.has(w)) return { surface: w, lemma: w, ...direct, form: 'base' }

  const irr = lex.irregular.get(w)
  if (irr) {
    const e = entry(lex, irr.base)!
    return { surface: w, lemma: irr.base, ...e, form: irr.form }
  }

  const tries: [string[], WordForm][] = [
    [stems(w, 'ing'), 'ing'],
    [stems(w, 'ed'), 'pastpp'],
    [stems(w, 'd').filter((s) => s.endsWith('e')), 'pastpp'],
    [w.endsWith('ies') ? [w.slice(0, -3) + 'y'] : [], 'third'],
    [stems(w, 'es'), 'third'],
    [stems(w, 's'), 'third'],
    // Comparatives and superlatives of adjectives (warmer → warm). Never verbs (user ≠ use).
    [stems(w, 'er').concat(stems(w, 'est')), 'base'],
  ]
  for (const [cands, form] of tries) {
    for (const c of cands) {
      const e = entry(lex, c)
      if (!e || (form === 'base' && e.verb)) continue
      // A plural noun is not a verb form: "sensors" → plural of "sensor".
      const f: WordForm = form === 'third' && !e.verb ? 'plural' : form
      if ((form === 'ing' || form === 'pastpp') && !e.verb) return { surface: w, lemma: c, ...e, form: 'base' }
      return { surface: w, lemma: c, ...e, form: f }
    }
  }
  return null
}

/** Regular or irregular forms of a verb. */
export function verbForms(v: VerbEntry) {
  const base = v.v
  const regularPast = base.endsWith('e')
    ? base + 'd'
    : /[^aeiou]y$/.test(base)
      ? base.slice(0, -1) + 'ied'
      : doubles(base)
        ? base + base.slice(-1) + 'ed'
        : base + 'ed'
  const ing = base === 'be' ? 'being' : base.endsWith('ie') ? base.slice(0, -2) + 'ying' : base.endsWith('e') && !base.endsWith('ee') ? base.slice(0, -1) + 'ing' : doubles(base) ? base + base.slice(-1) + 'ing' : base + 'ing'
  const third = base === 'be' ? 'is' : base === 'have' ? 'has' : /(s|sh|ch|x|z|o)$/.test(base) ? base + 'es' : /[^aeiou]y$/.test(base) ? base.slice(0, -1) + 'ies' : base + 's'
  return {
    base,
    past: v.past ?? regularPast,
    pp: v.pp ?? regularPast,
    ing,
    third,
    irregular: Boolean(v.past || v.pp),
  }
}

/** Short one-syllable verbs ending consonant-vowel-consonant double the last letter (stop → stopped). */
function doubles(base: string): boolean {
  if (['plan', 'stop', 'drop', 'shop', 'ship', 'chat', 'fit', 'plug', 'jog', 'prefer', 'occur', 'recur', 'admit', 'regret', 'refer'].includes(base)) return true
  return false
}

export const formLabelPt: Record<WordForm, string> = {
  base: 'forma básica',
  past: 'forma do passado (Simple Past)',
  pp: 'forma de particípio (usada no Present Perfect e na voz passiva)',
  pastpp: 'forma de passado (Simple Past) ou particípio (Present Perfect)',
  ing: 'forma -ing (tempos contínuos ou como substantivo)',
  third: 'forma do presente com he / she / it (ganha -s)',
  plural: 'plural',
  contraction: 'contração',
}

/** Edit distance with adjacent swaps (Damerau–Levenshtein, optimal string alignment). */
function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)] as number[])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
    }
  return d[a.length][b.length]
}

/** Dictionary words close to a misspelled one ("wheather" → "weather"), closest first. */
export function spellingSuggestions(lex: Lexicon, raw: string, limit = 3): string[] {
  const w = normalizeWord(raw)
  if (w.length < 3 || lookup(lex, w)) return []
  const max = w.length <= 4 ? 1 : 2
  const scored: [string, number][] = []
  for (const cand of new Set([...Object.keys(lex.words), ...lex.verbs.keys()])) {
    if (Math.abs(cand.length - w.length) > max || cand.includes(' ')) continue
    const dist = distance(w, cand)
    if (dist <= max) scored.push([cand, dist])
  }
  return scored.sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0])).slice(0, limit).map(([c]) => c)
}
