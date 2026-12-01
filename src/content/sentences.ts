import { units } from '.'
import glossary from './glossary.json'
import dialogues from './dialogues.json'
import phrasebook from './phrasebook.json'

let cache: string[] | null = null

/** Every English example sentence in the app's content (course, glossary, dialogues, phrasebook). */
export function contentSentences(): string[] {
  if (!cache) {
    cache = [
      ...units.flatMap((u) => u.lessons.flatMap((l) => l.vocab.map((v) => v.sentence))),
      ...glossary.map((g) => g.example),
      ...dialogues.flatMap((d) => d.lines.map((l) => l.text)),
      ...phrasebook.map((p) => p.en),
    ]
    cache = [...new Set(cache)]
  }
  return cache
}

/** Sentences that contain the word (whole word, any case). */
export function sentencesWith(word: string, extra: string[] = [], limit = 6): string[] {
  const re = new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i')
  return [...new Set([...extra, ...contentSentences()])].filter((s) => re.test(s)).slice(0, limit)
}
