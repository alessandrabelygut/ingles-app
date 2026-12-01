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
