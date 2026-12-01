import { describe, expect, it } from 'vitest'
import { DAY_MS, MIN_EF, RELEARN_DELAY_MS, isMastered, newCardState, nextEf, review, type Grade } from './sm2'

const NOW = 1_700_000_000_000

function run(grades: Grade[]) {
  let s = newCardState(NOW)
  let t = NOW
  const intervals: number[] = []
  for (const g of grades) {
    s = review(s, g, t)
    intervals.push(s.interval)
    t = s.due
  }
  return { state: s, intervals }
}

describe('SM-2', () => {
  it('brings a wrong card back within the same session', () => {
    const s = review(newCardState(NOW), 0, NOW)
    expect(s.due).toBe(NOW + RELEARN_DELAY_MS)
    expect(s.interval).toBe(0)
    expect(s.reps).toBe(0)
  })

  it('grows intervals with consecutive Good answers (1, 6, then × EF)', () => {
    const { intervals } = run([2, 2, 2, 2])
    expect(intervals.slice(0, 2)).toEqual([1, 6])
    for (let i = 1; i < intervals.length; i++) expect(intervals[i]).toBeGreaterThan(intervals[i - 1])
  })

  it('orders the buttons: Hard < Good < Easy', () => {
    const base = run([2, 2, 2]).state
    const hard = review(base, 1, NOW).interval
    const good = review(base, 2, NOW).interval
    const easy = review(base, 3, NOW).interval
    expect(hard).toBeLessThan(good)
    expect(good).toBeLessThan(easy)
  })

  it('resets the streak after a failure, then grows again', () => {
    const { intervals } = run([2, 2, 2, 0, 2, 2])
    expect(intervals[3]).toBe(0)
    expect(intervals[4]).toBe(1)
    expect(intervals[5]).toBeGreaterThan(intervals[4])
  })

  it('never lets the ease factor drop below 1.3', () => {
    const { state } = run([0, 0, 0, 0, 0, 0, 0, 0, 0, 0])
    expect(state.ef).toBe(MIN_EF)
    expect(nextEf(1.3, 0)).toBe(MIN_EF)
  })

  it('keeps EF for Good and raises it for Easy', () => {
    expect(nextEf(2.5, 4)).toBe(2.5)
    expect(nextEf(2.5, 5)).toBeGreaterThan(2.5)
    expect(nextEf(2.5, 3)).toBeLessThan(2.5)
  })

  it('sets due = now + interval days', () => {
    const s = review(newCardState(NOW), 2, NOW)
    expect(s.due).toBe(NOW + DAY_MS)
  })

  it('marks a card mastered at 21+ days', () => {
    expect(isMastered({ interval: 20 })).toBe(false)
    expect(isMastered({ interval: 21 })).toBe(true)
    const { intervals } = run([2, 2, 2, 2])
    expect(isMastered({ interval: intervals[3] })).toBe(true)
  })
})
