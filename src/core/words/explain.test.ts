import { describe, expect, it } from 'vitest'
import { buildLexicon, lookup } from './lexicon'
import { explainWord } from './explain'

const lex = buildLexicon({ sensor: 'sensor' }, [{ v: 'arrive', pt: 'chegar' }, { v: 'catch', pt: 'pegar', past: 'caught', pp: 'caught' }])

describe('explainWord', () => {
  it('introduces a past form of a regular verb', () => {
    expect(explainWord(lookup(lex, 'arrived')!)).toEqual([
      '“arrived” é o verbo “arrive” na forma do passado (Simple Past).',
      '“arrive” = chegar.',
      'É um verbo regular: passado e particípio terminam em -ed (arrived).',
    ])
  })
  it('shows irregular forms', () => {
    expect(explainWord(lookup(lex, 'caught')!)[2]).toBe('É um verbo irregular: catch → caught (passado) → caught (particípio). Vale decorar.')
  })
  it('explains plurals and contractions', () => {
    expect(explainWord(lookup(lex, 'sensors')!)).toEqual(['“sensors” é o plural de “sensor”.', '“sensor” = sensor.'])
    expect(explainWord(lookup(lex, "don't")!)).toEqual(["“don't” é a forma curta de “do not”."])
  })
})
