// SM-2 spaced repetition, adapted to four buttons. Pure functions, no I/O.

/** 0 = Errei, 1 = Difícil, 2 = Bom, 3 = Fácil */
export type Grade = 0 | 1 | 2 | 3

export interface SrsState {
  /** Ease factor (SM-2 "EF"), never below MIN_EF. */
  ef: number
  /** Current interval in days (0 = still learning). */
  interval: number
  /** Consecutive successful reviews. */
  reps: number
  /** Next due time, epoch ms. */
  due: number
}

export const MIN_EF = 1.3
export const INITIAL_EF = 2.5
export const DAY_MS = 24 * 60 * 60 * 1000
/** A failed card comes back in the same session. */
export const RELEARN_DELAY_MS = 10 * 60 * 1000
/** A card with an interval of at least this many days counts as mastered. */
export const MASTERED_INTERVAL_DAYS = 21

const QUALITY: Record<Grade, number> = { 0: 0, 1: 3, 2: 4, 3: 5 }
const HARD_FACTOR = 1.2
const EASY_BONUS = 1.3

export function newCardState(now: number): SrsState {
  return { ef: INITIAL_EF, interval: 0, reps: 0, due: now }
}

export function nextEf(ef: number, quality: number): number {
  const updated = ef + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
  return Math.max(MIN_EF, Math.round(updated * 1000) / 1000)
}

export function review(state: SrsState, grade: Grade, now: number): SrsState {
  const q = QUALITY[grade]
  const ef = nextEf(state.ef, q)

  if (grade === 0) {
    return { ef, interval: 0, reps: 0, due: now + RELEARN_DELAY_MS }
  }

  const reps = state.reps + 1
  let interval: number
  if (reps === 1) interval = grade === 3 ? 4 : 1
  else if (reps === 2) interval = grade === 1 ? 3 : grade === 3 ? 8 : 6
  else if (grade === 1) interval = state.interval * HARD_FACTOR
  else if (grade === 3) interval = state.interval * ef * EASY_BONUS
  else interval = state.interval * ef

  interval = Math.max(state.interval + 1, Math.round(interval))
  return { ef, interval, reps, due: now + interval * DAY_MS }
}

export function isMastered(state: Pick<SrsState, 'interval'>): boolean {
  return state.interval >= MASTERED_INTERVAL_DAYS
}

export function isCorrect(grade: Grade): boolean {
  return grade > 0
}
