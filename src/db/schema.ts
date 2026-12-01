import Dexie, { type EntityTable } from 'dexie'
import type { LevelId } from '../content/types'

export type CardOrigin = 'course' | 'document' | 'word'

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

/** A word or expression the learner saved ("Minhas palavras"). */
export interface MyWordRecord {
  id: string
  /** As the learner saw or typed it, e.g. "arrived". */
  term: string
  /** Dictionary form, e.g. "arrive". Same as term for expressions and unknown words. */
  lemma: string
  translationPt: string
  /** Sentence where it was found, or one the learner wrote. */
  sentence?: string
  /** Optional complement for the generated verb sentences ("at the hotel"). */
  complement?: string
  isVerb: boolean
  source: 'tap' | 'manual' | 'phrase'
  /** Where it was saved from (lesson, review, episode name…). */
  origin?: string
  /** "expression" for passages of several words (carry out, according to…). Words have none. */
  kind?: 'word' | 'expression'
  /** Entry of the built-in expression bank, when the passage is in it. */
  expressionId?: string
  /** Portuguese translation of `sentence` (hand-written or the learner's own). */
  sentencePt?: string
  createdAt: number
}

/** A Portuguese sentence the phrasebook did not know, kept to learn later. */
export interface PhraseToLearnRecord {
  id: string
  pt: string
  /** The learner's own English version, when she finds it. */
  en?: string
  createdAt: number
}

export interface EpisodeRecord {
  /** `${series}|${season}|${episode}` */
  id: string
  series: string
  season: number
  episode: number
  title?: string
  lines: { text: string; start: number }[]
  /** Index of the last line read. */
  position: number
  /** The learner's own Portuguese translation of a line, by line index. */
  translations?: Record<number, string>
  importedAt: number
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
  myWords!: EntityTable<MyWordRecord, 'id'>
  phrasesToLearn!: EntityTable<PhraseToLearnRecord, 'id'>
  episodes!: EntityTable<EpisodeRecord, 'id'>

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
    this.version(2).stores({
      myWords: 'id, lemma, createdAt',
      phrasesToLearn: 'id, createdAt',
      episodes: 'id, series, importedAt',
    })
  }
}

export const db = new AppDB()
