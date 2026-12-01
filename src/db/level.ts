import { getLevel } from '../content'
import type { LevelId } from '../content/types'
import { recentAccuracy } from '../core/srs/queue'
import { levelProgress, type ProgressResult } from '../core/progress/levelProgress'
import { MASTERED_INTERVAL_DAYS } from '../core/srs/sm2'
import { db, type AppDB, type LevelStateRecord } from './schema'

export async function getLevelState(database: AppDB = db): Promise<LevelStateRecord | undefined> {
  return database.levelState.get('me')
}

export async function setLevel(level: LevelId, now = Date.now(), database: AppDB = db) {
  const prev = await database.levelState.get('me')
  const unlocked = Array.from(new Set([...(prev?.unlocked ?? []), level]))
  await database.levelState.put({ id: 'me', current: level, unlocked, history: [...(prev?.history ?? []), { level, at: now }] })
}

export interface LevelSnapshot {
  level: LevelId
  progress: ProgressResult
  lessonsDone: number
  masteredCards: number
  missionsDone: number
  accuracy: number | null
}

/** Reads everything the level bar needs. Document cards and their reviews are excluded. */
export async function levelSnapshot(level: LevelId, database: AppDB = db): Promise<LevelSnapshot> {
  const [lessonsDone, masteredCards, missionsDone, reviews] = await Promise.all([
    database.lessonProgress.where('level').equals(level).count(),
    database.cards.where('level').equals(level).filter((c) => c.origin === 'course' && c.interval >= MASTERED_INTERVAL_DAYS).count(),
    database.missionAttempts.where('level').equals(level).filter((m) => m.completedAt !== undefined).count(),
    database.reviews.where('origin').equals('course').toArray(),
  ])
  const accuracy = recentAccuracy(reviews, 100)
  return {
    level,
    lessonsDone,
    masteredCards,
    missionsDone,
    accuracy,
    progress: levelProgress({ level: getLevel(level), lessonsDone, masteredCards, missionsDone, accuracy }),
  }
}

/** Moves to the next level if the rules allow it. Returns the new level or null. */
export async function tryLevelUp(database: AppDB = db): Promise<LevelId | null> {
  const state = await getLevelState(database)
  if (!state) return null
  const snap = await levelSnapshot(state.current, database)
  const next = getLevel(state.current).next
  if (!snap.progress.canLevelUp || !next) return null
  await setLevel(next, Date.now(), database)
  return next
}
