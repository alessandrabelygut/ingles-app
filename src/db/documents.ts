import type { DocType } from '../core/documents/extract'
import { NEW_DUE } from '../core/srs/queue'
import { newCardState } from '../core/srs/sm2'
import { db, type AppDB, type CardRecord } from './schema'

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

/** Saves the extracted text and creates the document's own deck. */
export async function importDocument(name: string, type: DocType, text: string, database: AppDB = db): Promise<string> {
  const id = `doc-${uid()}`
  await database.transaction('rw', database.documents, database.decks, async () => {
    await database.documents.add({ id, name, type, text, importedAt: Date.now() })
    await database.decks.add({ id: `deck-${id}`, name, docId: id })
  })
  return id
}

export async function createThemeDeck(name: string, database: AppDB = db): Promise<string> {
  const id = `deck-${uid()}`
  await database.decks.add({ id, name, theme: name })
  return id
}

export interface NewDocCard {
  term: string
  sentence: string
  translation: string
  note?: string
  docId: string
  deckId: string
}

export async function addDocumentCard(c: NewDocCard, now = Date.now(), database: AppDB = db): Promise<CardRecord> {
  const card: CardRecord = {
    id: `dc-${uid()}`,
    origin: 'document',
    deckId: c.deckId,
    docId: c.docId,
    front: c.term.trim(),
    sentence: c.sentence.trim(),
    back: c.translation.trim(),
    note: c.note?.trim() || undefined,
    createdAt: now,
    ...newCardState(now),
    due: NEW_DUE,
  }
  await database.cards.add(card)
  return card
}

/** Removes a document, its own deck and the cards created from it. */
export async function deleteDocument(id: string, database: AppDB = db) {
  await database.transaction('rw', database.documents, database.decks, database.cards, async () => {
    await database.cards.where('docId').equals(id).delete()
    await database.decks.where('docId').equals(id).delete()
    await database.documents.delete(id)
  })
}
