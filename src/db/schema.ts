import Dexie, { type EntityTable } from 'dexie'
import type { LevelId } from '../content/types'

export type CardOrigin = 'course' | 'document'

export interface CardRecord {
  id: string
  origin: CardOrigin
  deckId: string
  /** Level the card belongs to (course cards only). Document cards never count towards the level bar. */
  level?: LevelId
  front: string
  sentence: string
  back: string
  note?: string
  docId?: string
  // SM-2 state
  ef: number
  interval: number
  reps: number
  due: number
  createdAt: number
}

import type { Grade } from '../core/srs/sm2'
export type { Grade }

export interface ReviewRecord {
  id?: number
  cardId: string
  origin: CardOrigin
  grade: Grade
  correct: boolean
  at: number
}

export interface LessonProgressRecord {
  lessonId: string
  unitId: string
  level: LevelId
  completedAt: number
  score: number
}

export interface MissionAttemptRecord {
  id: string
  missionId: string
  level: LevelId
  text?: string
  audio?: Blob
  checklist: boolean[]
  completedAt?: number
}

export interface DocumentRecord {
  id: string
  name: string
  type: 'pdf' | 'docx' | 'txt' | 'md'
  text: string
  importedAt: number
}

export interface DeckRecord {
  id: string
  name: string
  docId?: string
  theme?: string
}

export interface LevelStateRecord {
  id: 'me'
  current: LevelId
  unlocked: LevelId[]
  history: { level: LevelId; at: number }[]
}

export interface DailyLogRecord {
  date: string // YYYY-MM-DD
  minutes: number
  cardsReviewed: number
  lessonsDone: number
  newIntroduced?: number
}

export class AppDB extends Dexie {
  cards!: EntityTable<CardRecord, 'id'>
  reviews!: EntityTable<ReviewRecord, 'id'>
  lessonProgress!: EntityTable<LessonProgressRecord, 'lessonId'>
  missionAttempts!: EntityTable<MissionAttemptRecord, 'id'>
  documents!: EntityTable<DocumentRecord, 'id'>
  decks!: EntityTable<DeckRecord, 'id'>
  levelState!: EntityTable<LevelStateRecord, 'id'>
  dailyLog!: EntityTable<DailyLogRecord, 'date'>

  constructor(name = 'ingles-app') {
    super(name)
    this.version(1).stores({
      cards: 'id, origin, deckId, level, due, docId, interval',
      reviews: '++id, cardId, origin, at',
      lessonProgress: 'lessonId, unitId, level',
      missionAttempts: 'id, missionId, level, completedAt',
      documents: 'id, importedAt',
      decks: 'id, docId',
      levelState: 'id',
      dailyLog: 'date',
    })
  }
}

export const db = new AppDB()
