import type { ExpressionEntry } from '../core/words/expressions'
import bank from './expressions.json'

/** Built-in bank of phrasal verbs, expressions and collocations (travel, work, conversation). */
export const expressions = bank as ExpressionEntry[]

export const kindLabelPt: Record<ExpressionEntry['kind'], string> = {
  phrasal: 'Phrasal verb',
  expression: 'Expressão',
  collocation: 'Combinação comum',
}
