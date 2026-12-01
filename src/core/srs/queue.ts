// Builds the daily review queue from course and document cards. Pure function.

/** Cards not yet introduced carry this due date. */
export const NEW_DUE = Number.MAX_SAFE_INTEGER

export interface QueueCard {
  id: string
  due: number
  createdAt: number
}

export function isNew(card: Pick<QueueCard, 'due'>): boolean {
  return card.due === NEW_DUE
}

/**
 * Due cards first (oldest due first), then new cards (oldest first) up to the remaining daily limit.
 * @param newIntroducedToday how many new cards were already started today
 */
export function buildQueue<T extends QueueCard>(cards: T[], now: number, newPerDay: number, newIntroducedToday: number): T[] {
  const due = cards.filter((c) => !isNew(c) && c.due <= now).sort((a, b) => a.due - b.due)
  const room = Math.max(0, newPerDay - newIntroducedToday)
  const fresh = cards.filter(isNew).sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id)).slice(0, room)
  return [...due, ...fresh]
}

/** Accuracy over the most recent `n` reviews (0..1), or null with no reviews. */
export function recentAccuracy(reviews: { correct: boolean; at: number }[], n = 100): number | null {
  const last = [...reviews].sort((a, b) => b.at - a.at).slice(0, n)
  if (last.length === 0) return null
  return last.filter((r) => r.correct).length / last.length
}
