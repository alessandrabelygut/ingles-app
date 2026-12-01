import { describe, expect, it } from 'vitest'
import { NEW_DUE, buildQueue, recentAccuracy } from './queue'

const card = (id: string, due: number, createdAt = 0) => ({ id, due, createdAt })

describe('daily queue', () => {
  it('puts due cards first, oldest first, and skips future cards', () => {
    const q = buildQueue([card('late', 50), card('future', 500), card('older', 10)], 100, 10, 0)
    expect(q.map((c) => c.id)).toEqual(['older', 'late'])
  })

  it('limits new cards per day, counting the ones already started today', () => {
    const cards = Array.from({ length: 8 }, (_, i) => card(`n${i}`, NEW_DUE, i))
    expect(buildQueue(cards, 0, 5, 0)).toHaveLength(5)
    expect(buildQueue(cards, 0, 5, 3).map((c) => c.id)).toEqual(['n0', 'n1'])
    expect(buildQueue(cards, 0, 5, 9)).toHaveLength(0)
  })

  it('mixes due and new cards from any origin', () => {
    const q = buildQueue([card('new', NEW_DUE), card('due', 1)], 5, 10, 0)
    expect(q.map((c) => c.id)).toEqual(['due', 'new'])
  })
})

describe('recent accuracy', () => {
  it('uses only the last 100 reviews', () => {
    const old = Array.from({ length: 100 }, (_, i) => ({ correct: false, at: i }))
    const recent = Array.from({ length: 100 }, (_, i) => ({ correct: true, at: 1000 + i }))
    expect(recentAccuracy([...old, ...recent])).toBe(1)
  })
  it('is null without reviews', () => {
    expect(recentAccuracy([])).toBeNull()
  })
})
