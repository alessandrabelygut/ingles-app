// Example sentences of a verb across the tenses of the course (B1 → B2), built from templates.
import { verbForms, type VerbEntry } from './lexicon'

export interface TenseSentence {
  tense: string
  /** Level where the course teaches this tense. */
  level: 'B1' | 'B2'
  /** Short rule in Portuguese. */
  rulePt: string
  sentence: string
  /** The verb phrase inside the sentence (blanked in fill-in exercises). */
  answer: string
}

type Forms = ReturnType<typeof verbForms>

interface Template {
  tense: string
  level: 'B1' | 'B2'
  rulePt: string
  build: (f: Forms, c: string) => { before: string; answer: string; after: string }
}

const pastOf = (f: Forms, plural = false) => {
  const parts = f.past.split('/').map((s) => s.trim())
  return parts.length > 1 ? parts[plural ? 1 : 0] : parts[0]
}
const ppOf = (f: Forms) => f.pp.split('/')[0].trim()
const isBe = (f: Forms) => f.base === 'be'

const templates: Template[] = [
  { tense: 'Simple Present', level: 'B1', rulePt: 'Rotina e fatos. Com he/she/it, o verbo ganha -s.',
    build: (f, c) => (isBe(f) ? { before: 'She', answer: 'is', after: 'usually ' + c } : { before: 'She usually', answer: f.third, after: c }) },
  { tense: 'Simple Present (negativa)', level: 'B1', rulePt: 'don’t / doesn’t + verbo na forma básica.',
    build: (f, c) => (isBe(f) ? { before: 'I', answer: 'am not', after: c } : { before: 'I', answer: "don't " + f.base, after: c + ' on Sundays' }) },
  { tense: 'Present Continuous', level: 'B1', rulePt: 'Acontecendo agora: am/is/are + verbo-ing.',
    build: (f, c) => ({ before: 'We', answer: 'are ' + f.ing, after: c + ' right now' }) },
  { tense: 'Simple Past', level: 'B1', rulePt: 'Ação terminada no passado. Regular: -ed; irregular: forma própria.',
    build: (f, c) => ({ before: 'They', answer: pastOf(f, true), after: c + ' yesterday' }) },
  { tense: 'Simple Past (pergunta)', level: 'B1', rulePt: 'Did + sujeito + verbo na forma básica.',
    build: (f, c) => (isBe(f) ? { before: '', answer: 'Were you', after: c + ' last week' } : { before: '', answer: 'Did you ' + f.base, after: c + ' last week' }) },
  { tense: 'Past Continuous', level: 'B1', rulePt: 'Estava acontecendo: was/were + verbo-ing.',
    build: (f, c) => ({ before: 'I', answer: 'was ' + f.ing, after: c + ' when you called' }) },
  { tense: 'Going to', level: 'B1', rulePt: 'Plano já decidido: am/is/are going to + verbo.',
    build: (f, c) => ({ before: 'We', answer: 'are going to ' + f.base, after: c + ' next week' }) },
  { tense: 'Will', level: 'B1', rulePt: 'Decisão na hora, promessa ou previsão: will + verbo.',
    build: (f, c) => ({ before: 'I think I', answer: 'will ' + f.base, after: c + ' tomorrow' }) },
  { tense: 'Future Continuous', level: 'B1', rulePt: 'Estará acontecendo num momento do futuro: will be + verbo-ing.',
    build: (f, c) => ({ before: 'This time tomorrow, I', answer: 'will be ' + f.ing, after: c }) },
  { tense: 'Would / Should', level: 'B1', rulePt: 'Conselho (should) ou hipótese (would) + verbo.',
    build: (f, c) => ({ before: 'You', answer: 'should ' + f.base, after: c + ' soon' }) },
  { tense: 'Used to', level: 'B1', rulePt: 'Hábito do passado que acabou: used to + verbo.',
    build: (f, c) => ({ before: 'I', answer: 'used to ' + f.base, after: c + ' every week' }) },
  { tense: 'First Conditional', level: 'B1', rulePt: 'If + presente, will + verbo (situação real).',
    build: (f, c) => ({ before: 'If I have time, I', answer: 'will ' + f.base, after: c }) },
  { tense: 'Present Perfect', level: 'B2', rulePt: 'Experiência ou resultado agora: have/has + particípio.',
    build: (f, c) => ({ before: 'She', answer: 'has just ' + ppOf(f), after: c }) },
  { tense: 'Present Perfect (pergunta)', level: 'B2', rulePt: 'Have you ever + particípio? = Você já…?',
    build: (f, c) => ({ before: '', answer: 'Have you ever ' + ppOf(f), after: c }) },
  { tense: 'Present Perfect Continuous', level: 'B2', rulePt: 'Vem acontecendo até agora: have/has been + verbo-ing.',
    build: (f, c) => ({ before: 'I', answer: 'have been ' + f.ing, after: c + ' since Monday' }) },
  { tense: 'Past Perfect', level: 'B2', rulePt: 'Antes de outro passado: had + particípio.',
    build: (f, c) => ({ before: 'He', answer: 'had already ' + ppOf(f), after: c + ' when I arrived' }) },
  { tense: 'Second Conditional', level: 'B2', rulePt: 'Hipótese: If + passado, would + verbo.',
    build: (f, c) => ({ before: 'If I had more time, I', answer: 'would ' + f.base, after: c }) },
  { tense: 'Third Conditional', level: 'B2', rulePt: 'Passado que não aconteceu: would have + particípio.',
    build: (f, c) => ({ before: 'If you had asked me, I', answer: 'would have ' + ppOf(f), after: c }) },
  { tense: 'Should have', level: 'B2', rulePt: 'Arrependimento ou crítica: should have + particípio.',
    build: (f, c) => ({ before: 'We', answer: 'should have ' + ppOf(f), after: c + ' earlier' }) },
]

function join(...parts: string[]): string {
  return parts.map((p) => p.trim()).filter(Boolean).join(' ')
}

function finish(text: string, question: boolean): string {
  const t = text.charAt(0).toUpperCase() + text.slice(1)
  return t + (question ? '?' : '.')
}

/**
 * One sentence per tense for the verb. `complement` overrides the entry's default one.
 * `particle` turns it into a phrasal verb: "carry" + "out" → "They carried out the mapping yesterday."
 */
export function tenseSentences(verb: VerbEntry, complement = verb.c ?? '', particle = ''): TenseSentence[] {
  const f = verbForms(verb)
  // "be" has no natural continuous forms in these templates (*we are being at the office).
  const usable = f.base === 'be' ? templates.filter((t) => !t.tense.includes('Continuous')) : templates
  return usable.map((t) => {
    const built = t.build(f, complement)
    const { before, after } = built
    const answer = particle ? `${built.answer} ${particle}` : built.answer
    const question = t.tense.includes('pergunta')
    return { tense: t.tense, level: t.level, rulePt: t.rulePt, sentence: finish(join(before, answer, after), question), answer }
  })
}

export interface GapExercise {
  id: string
  tense: string
  /** Sentence with "_____" in place of the verb phrase. */
  gapped: string
  answer: string
  /** Hint shown next to the gap: the base verb and the tense. */
  hint: string
  full: string
}

/** Fill-in-the-gap exercises from tense sentences (one per tense). */
export function gapExercises(verb: VerbEntry, sentences = tenseSentences(verb), label = verb.v): GapExercise[] {
  return sentences.map((s, i) => {
    const idx = s.sentence.toLowerCase().indexOf(s.answer.toLowerCase())
    const gapped = s.sentence.slice(0, idx) + '_____' + s.sentence.slice(idx + s.answer.length)
    return { id: `${label}-${i}`, tense: s.tense, gapped, answer: s.sentence.slice(idx, idx + s.answer.length), hint: `${label} · ${s.tense}`, full: s.sentence }
  })
}

/** Gap exercises for a non-verb word: blank the word in example sentences that contain it. */
export function wordGapExercises(term: string, sentences: string[]): GapExercise[] {
  const re = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i')
  return sentences
    .filter((s) => re.test(s))
    .map((s, i) => {
      const m = s.match(re)!
      return { id: `${term}-${i}`, tense: '', gapped: s.replace(re, '_____'), answer: m[0], hint: term, full: s }
    })
}
