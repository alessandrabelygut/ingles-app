import { describe, expect, it } from 'vitest'
import { studyStreak } from './streak'

const now = new Date(2026, 11, 10, 15).getTime() // 10 Dec 2026, local time

describe('studyStreak', () => {
  it('is 0 with no study days', () => {
    expect(studyStreak([], now)).toBe(0)
  })
  it('counts consecutive days ending today', () => {
    expect(studyStreak(['2026-12-08', '2026-12-09', '2026-12-10'], now)).toBe(3)
  })
  it('keeps yesterday\'s streak before studying today', () => {
    expect(studyStreak(['2026-12-08', '2026-12-09'], now)).toBe(2)
  })
  it('stops at a gap', () => {
    expect(studyStreak(['2026-12-05', '2026-12-07', '2026-12-09', '2026-12-10'], now)).toBe(2)
  })
  it('is 0 when the last study day was two days ago', () => {
    expect(studyStreak(['2026-12-07', '2026-12-08'], now)).toBe(0)
  })
  it('crosses month boundaries', () => {
    expect(studyStreak(['2026-11-30', '2026-12-01'], new Date(2026, 11, 1, 9).getTime())).toBe(2)
  })
})
