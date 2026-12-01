import type { Exercise } from '../../content/types'

export interface LessonSession {
  queue: Exercise[]
  index: number
  /** Exercise ids answered correctly at the first try. */
  firstTryCorrect: string[]
  /** Exercise ids already re-queued (each wrong exercise comes back once). */
  retried: string[]
  totalOriginal: number
}

export function startSession(exercises: Exercise[]): LessonSession {
  return { queue: [...exercises], index: 0, firstTryCorrect: [], retried: [], totalOriginal: exercises.length }
}

export function current(s: LessonSession): Exercise | undefined {
  return s.queue[s.index]
}

/** Record the answer to the current exercise and move on. Wrong answers come back once at the end. */
export function answer(s: LessonSession, correct: boolean): LessonSession {
  const ex = s.queue[s.index]
  if (!ex) return s
  const isRetry = s.retried.includes(ex.id)
  const next: LessonSession = { ...s, index: s.index + 1 }
  if (correct && !isRetry) next.firstTryCorrect = [...s.firstTryCorrect, ex.id]
  if (!correct && !isRetry) {
    next.queue = [...s.queue, ex]
    next.retried = [...s.retried, ex.id]
  }
  return next
}

export function isFinished(s: LessonSession): boolean {
  return s.index >= s.queue.length
}

export function progress(s: LessonSession): number {
  return s.queue.length === 0 ? 1 : s.index / s.queue.length
}

/** Share of exercises right at the first try, 0..1. */
export function score(s: LessonSession): number {
  return s.totalOriginal === 0 ? 1 : s.firstTryCorrect.length / s.totalOriginal
}
