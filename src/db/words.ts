import { newCardState } from '../core/srs/sm2'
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
 */
export async function saveWord(word: NewWord, now = Date.now(), database: AppDB = db): Promise<MyWordRecord> {
  const id = wordId(word.lemma)
  return database.transaction('rw', database.myWords, database.cards, async () => {
    const prev = await database.myWords.get(id)
    const record: MyWordRecord = { ...prev, ...word, sentence: word.sentence ?? prev?.sentence, id, createdAt: prev?.createdAt ?? now }
    await database.myWords.put(record)
    const card = await database.cards.get(id)
    const sentence = record.sentence ?? record.lemma
    await database.cards.put({
      ...(card ?? { ...newCardState(now), due: now, createdAt: now }),
      id,
      origin: 'word',
      deckId: MY_WORDS_DECK,
      front: record.isVerb ? record.lemma : record.term,
      back: record.translationPt,
      sentence,
    })
    return record
  })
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
