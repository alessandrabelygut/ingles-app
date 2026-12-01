/** Local-date key (YYYY-MM-DD) for a timestamp. */
function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/**
 * Number of consecutive study days ending today (or yesterday, so the streak
 * is not lost before today's session). `studiedDays` are YYYY-MM-DD keys of
 * days with at least one lesson or review.
 */
export function studyStreak(studiedDays: Iterable<string>, now = Date.now()): number {
  const days = new Set(studiedDays)
  const cursor = new Date(now)
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1)
  let streak = 0
  while (days.has(dayKey(cursor))) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}
