import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { getLevel } from '../content'
import { newCardState } from '../core/srs/sm2'
import { levelSnapshot, setLevel, tryLevelUp } from './level'
import { AppDB, type CardRecord } from './schema'

async function fillLevel(db: AppDB, opts: { correctRatio: number; docCards?: number }) {
  const l = getLevel('B1')
  await db.lessonProgress.bulkAdd(Array.from({ length: l.totalLessons }, (_, i) => ({ lessonId: `l${i}`, unitId: 'u', level: 'B1' as const, completedAt: 1, score: 1 })))
  const card = (id: string, origin: 'course' | 'document'): CardRecord => ({
    id, origin, deckId: 'd', level: origin === 'course' ? 'B1' : undefined, front: id, sentence: id, back: id, createdAt: 0,
    ...newCardState(0), interval: 30,
  })
  await db.cards.bulkAdd(Array.from({ length: l.masteredCardsTarget }, (_, i) => card(`c${i}`, 'course')))
  await db.cards.bulkAdd(Array.from({ length: opts.docCards ?? 0 }, (_, i) => card(`d${i}`, 'document')))
  await db.missionAttempts.bulkAdd(Array.from({ length: l.totalMissions }, (_, i) => ({ id: `m${i}`, missionId: `m${i}`, level: 'B1' as const, checklist: [true], completedAt: 1 })))
  await db.reviews.bulkAdd(Array.from({ length: 100 }, (_, i) => ({ cardId: 'c0', origin: 'course' as const, grade: 2 as const, correct: i < opts.correctRatio * 100, at: i })))
}

describe('level state', () => {
  it('does not count document cards in the bar', async () => {
    const db = new AppDB('lvl-' + Math.random())
    const card = (id: string): CardRecord => ({ id, origin: 'document', deckId: 'd', front: id, sentence: id, back: id, createdAt: 0, ...newCardState(0), interval: 40 })
    await db.cards.bulkAdd(Array.from({ length: 500 }, (_, i) => card(`d${i}`)))
    expect((await levelSnapshot('B1', db)).masteredCards).toBe(0)
    await db.delete()
  })

  it('unlocks B2 only with a full bar and 80% accuracy', async () => {
    const low = new AppDB('lvl-' + Math.random())
    await setLevel('B1', 0, low)
    await fillLevel(low, { correctRatio: 0.7 })
    const snap = await levelSnapshot('B1', low)
    expect(snap.progress.percent).toBe(100)
    expect(snap.progress.needsConsolidation).toBe(true)
    expect(await tryLevelUp(low)).toBeNull()
    await low.delete()

    const ok = new AppDB('lvl-' + Math.random())
    await setLevel('B1', 0, ok)
    await fillLevel(ok, { correctRatio: 0.85 })
    expect(await tryLevelUp(ok)).toBe('B2')
    const state = await ok.levelState.get('me')
    expect(state?.current).toBe('B2')
    expect(state?.unlocked).toEqual(['B1', 'B2'])
    await ok.delete()
  })
})
