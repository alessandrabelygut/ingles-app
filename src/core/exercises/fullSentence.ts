import type { Exercise } from '../../content/types'

/**
 * The complete English sentence behind an exercise (gap filled with the answer), used for the
 * Portuguese translation and "listen" after answering. Null when the exercise has no sentence
 * (e.g. "Qual é o passado de buy?").
 */
export function fullSentence(e: Exercise): string | null {
  switch (e.type) {
    case 'fillBlank':
    case 'prepositionSwap':
      return e.sentence.replace(/_{2,}/, e.answer).replace(/\s*\([^)]*\)\s*$/, '').trim()
    case 'multipleChoice':
      return 'sentence' in e && typeof e.sentence === 'string' && /_{2,}/.test(e.sentence) ? e.sentence.replace(/_{2,}/, e.answer).trim() : null
    case 'listenChoose':
      return e.audioText
    case 'buildSentence':
    case 'transform':
      return e.answer
  }
}
