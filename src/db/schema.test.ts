import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { AppDB } from './schema'

describe('AppDB', () => {
  it('stores and queries course cards by due date', async () => {
    const db = new AppDB('test-' + Math.random())
    const base = { origin: 'course' as const, deckId: 'b1-01', level: 'B1' as const, sentence: 's', back: 'b', ef: 2.5, interval: 0, reps: 0, createdAt: 0 }
    await db.cards.bulkAdd([
      { ...base, id: 'a', front: 'a', due: 100 },
      { ...base, id: 'b', front: 'b', due: 50 },
    ])
    const due = await db.cards.where('due').belowOrEqual(60).toArray()
    expect(due.map((c) => c.id)).toEqual(['b'])
    await db.delete()
  })
})
