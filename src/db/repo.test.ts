import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { units } from '../content'
import { completeLesson } from './repo'
import { AppDB } from './schema'

describe('completeLesson', () => {
  it('records progress once and adds vocabulary cards without duplicates', async () => {
    const db = new AppDB('repo-' + Math.random())
    const unit = units[0]
    const lesson = unit.lessons[0]
    await completeLesson(unit, lesson, 0.5, 1000, db)
    await completeLesson(unit, lesson, 0.9, 2000, db)
    const p = await db.lessonProgress.get(lesson.id)
    expect(p?.score).toBe(0.9)
    expect(p?.completedAt).toBe(1000)
    expect(await db.cards.count()).toBe(lesson.vocab.length)
    await db.delete()
  })
})

describe('gradeCard', () => {
  it('updates the card, logs the review and counts a new card once', async () => {
    const { gradeCard } = await import('./repo')
    const db = new AppDB('grade-' + Math.random())
    const unit = units[0]
    await completeLesson(unit, unit.lessons[0], 1, 1000, db)
    const card = (await db.cards.toArray())[0]
    const after = await gradeCard(card, 2, 5000, db)
    expect(after.interval).toBe(1)
    const wrong = await gradeCard(after, 0, 6000, db)
    expect(wrong.due).toBe(6000 + 10 * 60 * 1000)
    expect(await db.reviews.count()).toBe(2)
    const log = (await db.dailyLog.toArray())[0]
    expect(log.cardsReviewed).toBe(2)
    expect(log.newIntroduced).toBe(1)
    await db.delete()
  })
})
