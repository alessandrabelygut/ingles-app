// Level progress bar. Pure function; formula documented in CLAUDE.md.
import type { Level } from '../../content/types'

export const WEIGHTS = { lessons: 0.4, cards: 0.4, missions: 0.2 } as const
export const LEVEL_UP_ACCURACY = 0.8

export interface ProgressInput {
  level: Pick<Level, 'totalLessons' | 'masteredCardsTarget' | 'totalMissions' | 'next'>
  lessonsDone: number
  /** Course cards of this level with interval ≥ 21 days. Document cards must not be counted. */
  masteredCards: number
  missionsDone: number
  /** Accuracy of the last 100 reviews (0..1), null when there are none. */
  accuracy: number | null
}

export interface ProgressResult {
  /** 0..100, rounded down so 100 only shows when everything is really complete. */
  percent: number
  parts: { lessons: number; cards: number; missions: number }
  remaining: { lessons: number; cards: number; missions: number }
  barFull: boolean
  /** Bar is full but accuracy is below 80%. */
  needsConsolidation: boolean
  canLevelUp: boolean
}

const ratio = (done: number, total: number) => (total <= 0 ? 1 : Math.min(1, Math.max(0, done) / total))

export function levelProgress(i: ProgressInput): ProgressResult {
  const parts = {
    lessons: ratio(i.lessonsDone, i.level.totalLessons),
    cards: ratio(i.masteredCards, i.level.masteredCardsTarget),
    missions: ratio(i.missionsDone, i.level.totalMissions),
  }
  const value = WEIGHTS.lessons * parts.lessons + WEIGHTS.cards * parts.cards + WEIGHTS.missions * parts.missions
  const percent = Math.floor(Math.round(value * 10000) / 100)
  const barFull = percent >= 100
  const accurateEnough = i.accuracy !== null && i.accuracy >= LEVEL_UP_ACCURACY
  return {
    percent,
    parts,
    remaining: {
      lessons: Math.max(0, i.level.totalLessons - i.lessonsDone),
      cards: Math.max(0, i.level.masteredCardsTarget - i.masteredCards),
      missions: Math.max(0, i.level.totalMissions - i.missionsDone),
    },
    barFull,
    needsConsolidation: barFull && !accurateEnough,
    canLevelUp: barFull && accurateEnough && i.level.next !== null,
  }
}

/** Text bar like "▓▓▓▓▓░░░░░" for accessibility labels and compact display. */
export function textBar(percent: number, width = 10): string {
  const filled = Math.round((Math.min(100, Math.max(0, percent)) / 100) * width)
  return '▓'.repeat(filled) + '░'.repeat(width - filled)
}
