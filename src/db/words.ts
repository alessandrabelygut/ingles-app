import { newCardState } from '../core/srs/sm2'
import type { LearnerWord } from '../core/words/learnerWords'
import { db, type AppDB, type MyWordRecord } from './schema'

export const MY_WORDS_DECK = 'my-words'

function slug(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9']+/g, '-').replace(/^-|-$/g, '')
}

/** Id of a saved word (and of its review card). */
export function wordId(lemma: string): string {
  return `w-${slug(lemma)}`
}

export type NewWord = Omit<MyWordRecord, 'id' | 'createdAt'>

/**
 * Saves a word to "Minhas palavras" and creates its review card (due today).
 * Saving the same dictionary form again updates the entry and keeps the card's progress.
 * A word saved without a translation ("traduzir depois") gets its card once the translation is written.
 */
export async function saveWord(word: NewWord, now = Date.now(), database: AppDB = db): Promise<MyWordRecord> {
  const id = wordId(word.lemma)
  return database.transaction('rw', database.myWords, database.cards, async () => {
    const prev = await database.myWords.get(id)
    const record: MyWordRecord = { ...prev, ...word, sentence: word.sentence ?? prev?.sentence, id, createdAt: prev?.createdAt ?? now }
    await database.myWords.put(record)
    if (!record.translationPt.trim()) return record
    const card = await database.cards.get(id)
    const sentence = record.sentence ?? record.lemma
    await database.cards.put({
      ...(card ?? { ...newCardState(now), due: now, createdAt: now }),
      id,
      origin: 'word',
      deckId: MY_WORDS_DECK,
      front: record.isVerb || record.kind === 'expression' ? record.lemma : record.term,
      back: record.translationPt,
      sentence,
    })
    return record
  })
}

/** Writes (or corrects) the translation of a saved word; creates its review card if it had none. */
export async function setWordTranslation(id: string, translationPt: string, database: AppDB = db) {
  const prev = await database.myWords.get(id)
  if (!prev) return
  await saveWord({ ...prev, translationPt: translationPt.trim() }, prev.createdAt, database)
}

/**
 * Adds words from a "palavras novas" file (another device, or a list sent back).
 * Words already saved keep their entry; only a missing translation is filled in. Returns how many were added.
 */
export async function importLearnerWords(words: LearnerWord[], now = Date.now(), database: AppDB = db): Promise<number> {
  let added = 0
  for (const w of words) {
    const prev = await database.myWords.get(wordId(w.lemma))
    if (prev && (prev.translationPt.trim() || !w.translationPt.trim())) continue
    if (prev) await setWordTranslation(prev.id, w.translationPt, database)
    else {
      await saveWord({ term: w.term, lemma: w.lemma, translationPt: w.translationPt, sentence: w.sentence, isVerb: w.isVerb, source: 'manual', origin: 'Lista importada' }, now, database)
      added++
    }
  }
  return added
}

export async function deleteWord(id: string, database: AppDB = db) {
  await database.transaction('rw', database.myWords, database.cards, async () => {
    await database.myWords.delete(id)
    await database.cards.delete(id)
  })
}

export async function addPhraseToLearn(pt: string, now = Date.now(), database: AppDB = db) {
  const id = `p-${now.toString(36)}-${slug(pt).slice(0, 30)}`
  await database.phrasesToLearn.put({ id, pt: pt.trim(), createdAt: now })
  return id
}

/** Text file with the saved phrases, to send to whoever maintains the phrasebook. */
export function phrasesExportText(rows: { pt: string; en?: string }[]): string {
  return ['Frases para aprender (Inglês na Prática)', '', ...rows.map((r, i) => `${i + 1}. ${r.pt}${r.en ? ` → ${r.en}` : ''}`)].join('\n')
}

/** Saves (or clears, when empty) the learner's own translation of a subtitle line. */
export async function saveLineTranslation(episodeId: string, line: number, pt: string, database: AppDB = db) {
  await database.transaction('rw', database.episodes, async () => {
    const ep = await database.episodes.get(episodeId)
    if (!ep) return
    const translations = { ...ep.translations }
    if (pt.trim()) translations[line] = pt.trim()
    else delete translations[line]
    await database.episodes.update(episodeId, { translations })
  })
}
