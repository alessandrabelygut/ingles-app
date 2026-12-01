import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { addDocumentCard, deleteDocument, importDocument } from './documents'
import { AppDB } from './schema'

describe('documents', () => {
  it('imports, adds a card to the review pool and deletes everything', async () => {
    const db = new AppDB('docs-' + Math.random())
    const id = await importDocument('protocol.pdf', 'pdf', 'Each data logger records the temperature.', db)
    const card = await addDocumentCard({ term: 'data logger', sentence: 'Each data logger records the temperature.', translation: 'registrador', docId: id, deckId: `deck-${id}` }, 1, db)
    expect(card.origin).toBe('document')
    expect(card.level).toBeUndefined()
    expect(await db.cards.count()).toBe(1)
    await deleteDocument(id, db)
    expect(await db.cards.count()).toBe(0)
    expect(await db.decks.count()).toBe(0)
    await db.delete()
  })
})
