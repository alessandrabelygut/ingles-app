import { describe, expect, it } from 'vitest'
import { cleanCue, decodeSubtitle, fixMojibake, guessEpisode, joinSentences, parseSrt } from './srt'

// Invented sample in the .srt format (no real subtitles in the repository).
const sample = `1
00:00:01,000 --> 00:00:02,500
NARRATOR:
Let me tell you

2
00:00:02,600 --> 00:00:04,000
a quick story about my trip.

3
00:00:04,100 --> 00:00:05,000
( laughs )

4
00:00:05,100 --> 00:00:06,000
<i>Did you miss the train?</i>

5
00:00:06,100 --> 00:00:07,000
- Yes.
- Again?
`

describe('srt import', () => {
  it('parses cues, drops sound cues and speaker labels', () => {
    const cues = parseSrt(sample)
    expect(cues.map((c) => c.text)).toEqual(['Let me tell you', 'a quick story about my trip.', 'Did you miss the train?', 'Yes. Again?'])
    expect(cues[0].start).toBe(1)
  })
  it('joins broken cues into sentences', () => {
    const lines = joinSentences(parseSrt(sample))
    expect(lines[0]).toEqual({ text: 'Let me tell you a quick story about my trip.', start: 1 })
    expect(lines).toHaveLength(3)
  })
  it('accepts text pasted with an escaped arrow', () => {
    expect(parseSrt('1\n00:00:01,000 --&gt; 00:00:02,000\nHello there.')).toEqual([{ text: 'Hello there.', start: 1 }])
  })
  it('repairs broken accents', () => {
    expect(fixMojibake('my fiancÃ©e')).toBe('my fiancée')
    expect(fixMojibake('donâ€™t')).toBe('don’t')
    expect(fixMojibake('café ok')).toBe('café ok')
  })
  it('decodes Windows-1252 files', () => {
    const bytes = new Uint8Array([0x63, 0x61, 0x66, 0xe9]) // "café" in 1252
    expect(decodeSubtitle(bytes.buffer)).toBe('café')
  })
  it('cleans tags and dashes', () => {
    expect(cleanCue('{\\an8}<b>- WOMAN: Hi!</b>')).toBe('Hi!')
  })
  it('guesses series and episode from the file name', () => {
    expect(guessEpisode('work.trip.diaries.S02E05.720p.srt')).toEqual({ series: 'Work Trip Diaries', season: 2, episode: 5 })
    expect(guessEpisode('my show 1x03.srt')).toEqual({ series: 'My Show', season: 1, episode: 3 })
    expect(guessEpisode('random.srt')).toEqual({ series: 'Random', season: 1, episode: 1 })
    expect(guessEpisode('Some Show S01E18 Nothing Happens After 2 A.M. (1080p x265 Grp).srt')).toEqual({ series: 'Some Show', season: 1, episode: 18, title: 'Nothing Happens After 2 A.M.' })
    expect(guessEpisode('Some Show S01E14  Zip, Zip (1080p).srt')).toMatchObject({ episode: 14, title: 'Zip, Zip' })
    expect(guessEpisode('Some.Show.S02E03.Night.Train.720p.WEB.srt')).toEqual({ series: 'Some Show', season: 2, episode: 3, title: 'Night Train' })
  })
})
