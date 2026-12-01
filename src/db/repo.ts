import type { Lesson, Unit } from '../content/types'
import { NEW_DUE } from '../core/srs/queue'
import { newCardState, review, isCorrect, type Grade } from '../core/srs/sm2'
import { db, type AppDB, type CardRecord, type DailyLogRecord } from './schema'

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
        due: NEW_DUE, // "new" until introduced by the daily new-card limit
      }))
    await database.cards.bulkAdd(fresh)
    const key = todayKey(now)
    const log = (await database.dailyLog.get(key)) ?? { date: key, minutes: 0, cardsReviewed: 0, lessonsDone: 0 }
    await database.dailyLog.put({ ...log, lessonsDone: log.lessonsDone + 1, minutes: log.minutes + lesson.estMinutes })
  })
}

async function bumpDaily(database: AppDB, now: number, change: (log: DailyLogRecord) => DailyLogRecord) {
  const key = todayKey(now)
  const log = (await database.dailyLog.get(key)) ?? { date: key, minutes: 0, cardsReviewed: 0, lessonsDone: 0 }
  await database.dailyLog.put(change(log))
}

/** Applies an answer to a card: updates its SM-2 state, logs the review and the daily habit. */
export async function gradeCard(card: CardRecord, grade: Grade, now = Date.now(), database: AppDB = db): Promise<CardRecord> {
  const wasNew = card.due === NEW_DUE
  const next = review(card, grade, now)
  const updated: CardRecord = { ...card, ...next }
  await database.transaction('rw', database.cards, database.reviews, database.dailyLog, async () => {
    await database.cards.put(updated)
    await database.reviews.add({ cardId: card.id, origin: card.origin, grade, correct: isCorrect(grade), at: now })
    await bumpDaily(database, now, (log) => ({
      ...log,
      cardsReviewed: log.cardsReviewed + 1,
      newIntroduced: (log.newIntroduced ?? 0) + (wasNew ? 1 : 0),
    }))
  })
  return updated
}
