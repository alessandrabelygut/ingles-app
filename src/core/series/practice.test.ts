import { describe, expect, it } from 'vitest'
import { buildLexicon } from '../words/lexicon'
import { episodePractice } from './practice'

const lex = buildLexicon({ station: 'estação', ticket: 'bilhete', coffee: 'café', the: 'o' }, [{ v: 'miss', pt: 'perder' }, { v: 'buy', pt: 'comprar', past: 'bought', pp: 'bought' }])
const lines = ['I bought the ticket at the station.', 'We missed the train.', 'Coffee, please.', 'Hi Maria.']

describe('episodePractice', () => {
  it('blanks saved words first', () => {
    const ex = episodePractice(lines, lex, new Set(['miss']), new Set(['the']), 2)
    expect(ex[0]).toMatchObject({ gapped: 'We _____ the train.', answer: 'missed' })
  })
  it('blanks the longest known word otherwise and skips lines without one', () => {
    const ex = episodePractice(lines, lex, new Set(), new Set(['the']), 10)
    expect(ex.map((e) => e.answer)).toEqual(['station', 'missed', 'Coffee'])
  })
})
