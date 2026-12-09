import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { AppDB } from './schema'
import { deleteWord, importLearnerWords, phrasesExportText, saveLineTranslation, saveWord, setWordTranslation } from './words'
import { importEpisode } from './series'

const word = { term: 'arrived', lemma: 'arrive', translationPt: 'chegar', sentence: 'We arrived late.', isVerb: true, source: 'tap' as const }

describe('my words', () => {
  it('saves a word with a review card due now, and keeps progress when saved again', async () => {
    const db = new AppDB('t-' + Math.random())
    await saveWord(word, 1000, db)
    const card = await db.cards.get('w-arrive')
    expect(card).toMatchObject({ origin: 'word', front: 'arrive', back: 'chegar', sentence: 'We arrived late.', due: 1000 })
    await db.cards.update('w-arrive', { interval: 6, due: 5000 })
    await saveWord({ ...word, term: 'arriving', sentence: undefined }, 2000, db)
    expect(await db.cards.get('w-arrive')).toMatchObject({ interval: 6, due: 5000, sentence: 'We arrived late.' })
    expect(await db.myWords.count()).toBe(1)
    await deleteWord('w-arrive', db)
    expect(await db.cards.count()).toBe(0)
    await db.delete()
  })
  it('keeps a word saved without translation, and makes its card once the translation is written', async () => {
    const db = new AppDB('t-' + Math.random())
    await saveWord({ term: 'gauge', lemma: 'gauge', translationPt: '', sentence: 'Check the gauge.', isVerb: false, source: 'tap' }, 1000, db)
    expect(await db.myWords.get('w-gauge')).toMatchObject({ translationPt: '' })
    expect(await db.cards.count()).toBe(0)
    await setWordTranslation('w-gauge', ' medidor ', db)
    expect(await db.cards.get('w-gauge')).toMatchObject({ back: 'medidor', sentence: 'Check the gauge.' })
    expect(await db.myWords.get('w-gauge')).toMatchObject({ translationPt: 'medidor', createdAt: 1000 })
    await db.delete()
  })
  it('imports a word list without touching words already saved', async () => {
    const db = new AppDB('t-' + Math.random())
    await saveWord({ term: 'gauge', lemma: 'gauge', translationPt: 'manômetro', isVerb: false, source: 'tap' }, 1000, db)
    await saveWord({ term: 'probe', lemma: 'probe', translationPt: '', isVerb: false, source: 'tap' }, 1000, db)
    const added = await importLearnerWords([
      { term: 'gauge', lemma: 'gauge', translationPt: 'medidor', isVerb: false },
      { term: 'probe', lemma: 'probe', translationPt: 'sonda', isVerb: false },
      { term: 'calibrated', lemma: 'calibrate', translationPt: 'calibrar', isVerb: true },
    ], 2000, db)
    expect(added).toBe(1)
    expect((await db.myWords.get('w-gauge'))?.translationPt).toBe('manômetro')
    expect((await db.myWords.get('w-probe'))?.translationPt).toBe('sonda')
    expect(await db.cards.get('w-calibrate')).toMatchObject({ front: 'calibrate', back: 'calibrar' })
    await db.delete()
  })
  it('exports phrases as text', () => {
    expect(phrasesExportText([{ pt: 'acabamos de chegar', en: 'We have just arrived.' }])).toContain('1. acabamos de chegar → We have just arrived.')
  })
  it('imports an episode from pasted subtitle text', async () => {
    const db = new AppDB('t-' + Math.random())
    const ep = await importEpisode({ series: 'Show', season: 1, episode: 2 }, '1\n00:00:01,000 --> 00:00:02,000\nHello\n\n2\n00:00:02,000 --> 00:00:03,000\nthere.', 1, db)
    expect(ep.lines).toEqual([{ text: 'Hello there.', start: 1 }])
    await expect(importEpisode({ series: 'Show', season: 1, episode: 3 }, 'nothing', 1, db)).rejects.toThrow()
    await db.delete()
  })
  it('saves an expression card under its dictionary form', async () => {
    const db = new AppDB('t-' + Math.random())
    await saveWord({ term: 'carried out by', lemma: 'carry out', translationPt: 'realizar', sentence: 'It was carried out by the team.', isVerb: true, source: 'tap', kind: 'expression', expressionId: 'carry-out' }, 1000, db)
    expect(await db.cards.get('w-carry-out')).toMatchObject({ front: 'carry out', back: 'realizar' })
    await db.delete()
  })
  it('keeps the learner\'s own translation of a subtitle line', async () => {
    const db = new AppDB('t-' + Math.random())
    await importEpisode({ series: 'Show', season: 1, episode: 1 }, '1\n00:00:01,000 --> 00:00:02,000\nSee you.', 1, db)
    await saveLineTranslation('Show|1|1', 0, ' Até mais. ', db)
    expect((await db.episodes.get('Show|1|1'))!.translations).toEqual({ 0: 'Até mais.' })
    await saveLineTranslation('Show|1|1', 0, '', db)
    expect((await db.episodes.get('Show|1|1'))!.translations).toEqual({})
    await db.delete()
  })
})
