import { describe, expect, it } from 'vitest'
import { levelProgress, textBar } from './levelProgress'

const level = { totalLessons: 30, masteredCardsTarget: 350, totalMissions: 8, next: 'B2' as const }
const base = { level, lessonsDone: 0, masteredCards: 0, missionsDone: 0, accuracy: null }

describe('levelProgress', () => {
  it('starts at 0%', () => {
    expect(levelProgress(base).percent).toBe(0)
  })

  it('weighs lessons 40%, cards 40%, missions 20%', () => {
    expect(levelProgress({ ...base, lessonsDone: 30 }).percent).toBe(40)
    expect(levelProgress({ ...base, masteredCards: 350 }).percent).toBe(40)
    expect(levelProgress({ ...base, missionsDone: 8 }).percent).toBe(20)
  })

  it('combines partial progress', () => {
    // 15/30 lessons = 20, 175/350 cards = 20, 4/8 missions = 10 → 50
    expect(levelProgress({ ...base, lessonsDone: 15, masteredCards: 175, missionsDone: 4 }).percent).toBe(50)
  })

  it('caps each part at 100% (extra cards cannot make up for missing missions)', () => {
    const r = levelProgress({ ...base, lessonsDone: 30, masteredCards: 9999, missionsDone: 0 })
    expect(r.percent).toBe(80)
    expect(r.barFull).toBe(false)
  })

  it('goes up when a lesson, a card or a mission is added', () => {
    const before = levelProgress({ ...base, lessonsDone: 10, masteredCards: 100, missionsDone: 2 }).percent
    expect(levelProgress({ ...base, lessonsDone: 11, masteredCards: 100, missionsDone: 2 }).percent).toBeGreaterThan(before)
    expect(levelProgress({ ...base, lessonsDone: 10, masteredCards: 110, missionsDone: 2 }).percent).toBeGreaterThan(before)
    expect(levelProgress({ ...base, lessonsDone: 10, masteredCards: 100, missionsDone: 3 }).percent).toBeGreaterThan(before)
  })

  it('reports what is missing', () => {
    expect(levelProgress({ ...base, lessonsDone: 12, masteredCards: 300, missionsDone: 8 }).remaining).toEqual({ lessons: 18, cards: 50, missions: 0 })
  })

  it('only allows level up with a full bar AND ≥ 80% accuracy', () => {
    const full = { ...base, lessonsDone: 30, masteredCards: 350, missionsDone: 8 }
    expect(levelProgress({ ...full, accuracy: 0.8 }).canLevelUp).toBe(true)
    const low = levelProgress({ ...full, accuracy: 0.79 })
    expect(low.canLevelUp).toBe(false)
    expect(low.needsConsolidation).toBe(true)
    expect(levelProgress({ ...full, accuracy: null }).canLevelUp).toBe(false)
    expect(levelProgress({ ...base, lessonsDone: 29, masteredCards: 350, missionsDone: 8, accuracy: 1 }).canLevelUp).toBe(false)
  })

  it('never levels up past the last level', () => {
    const r = levelProgress({ ...base, level: { ...level, next: null }, lessonsDone: 30, masteredCards: 350, missionsDone: 8, accuracy: 1 })
    expect(r.barFull).toBe(true)
    expect(r.canLevelUp).toBe(false)
  })

  it('draws a text bar', () => {
    expect(textBar(52)).toBe('▓▓▓▓▓░░░░░')
    expect(textBar(100)).toBe('▓▓▓▓▓▓▓▓▓▓')
  })
})
