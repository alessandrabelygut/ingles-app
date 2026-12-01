import type { Lesson, Unit } from '../content/types'
import { newCardState } from '../core/srs/sm2'
import { db, type AppDB, type CardRecord } from './schema'

export function todayKey(now = Date.now()): string {
  const d = new Date(now)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Saves the lesson result and adds its vocabulary as new course cards (existing cards keep their progress). */
export async function completeLesson(unit: Unit, lesson: Lesson, score: number, now = Date.now(), database: AppDB = db) {
  await database.transaction('rw', database.lessonProgress, database.cards, database.dailyLog, async () => {
    const prev = await database.lessonProgress.get(lesson.id)
    await database.lessonProgress.put({
      lessonId: lesson.id,
      unitId: unit.id,
      level: unit.level,
      completedAt: prev?.completedAt ?? now,
      score: Math.max(score, prev?.score ?? 0),
    })
    const existing = new Set((await database.cards.bulkGet(lesson.vocab.map((v) => v.id))).filter(Boolean).map((c) => c!.id))
    const fresh: CardRecord[] = lesson.vocab
      .filter((v) => !existing.has(v.id))
      .map((v) => ({
        id: v.id,
        origin: 'course',
        deckId: unit.id,
        level: unit.level,
        front: v.term,
        sentence: v.sentence,
        back: v.translationPt,
        note: v.note,
        createdAt: now,
        ...newCardState(now),
        due: Number.MAX_SAFE_INTEGER, // "new" until introduced by the daily new-card limit
      }))
    await database.cards.bulkAdd(fresh)
    const key = todayKey(now)
    const log = (await database.dailyLog.get(key)) ?? { date: key, minutes: 0, cardsReviewed: 0, lessonsDone: 0 }
    await database.dailyLog.put({ ...log, lessonsDone: log.lessonsDone + 1, minutes: log.minutes + lesson.estMinutes })
  })
}
