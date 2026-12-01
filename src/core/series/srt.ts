// Subtitle (.srt) import: decoding, cleaning and joining cues into whole sentences. Runs on the device.

export interface SubtitleLine {
  text: string
  /** Start time in seconds. */
  start: number
}

// Windows-1252 characters that stand for bytes 0x80–0x9f when UTF-8 text was decoded as 1252.
const cp1252: Record<string, number> = {
  '€': 0x80, '‚': 0x82, 'ƒ': 0x83, '„': 0x84, '…': 0x85, '†': 0x86, '‡': 0x87, 'ˆ': 0x88, '‰': 0x89, 'Š': 0x8a, '‹': 0x8b,
  'Œ': 0x8c, 'Ž': 0x8e, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, '˜': 0x98, '™': 0x99,
  'š': 0x9a, '›': 0x9b, 'œ': 0x9c, 'ž': 0x9e, 'Ÿ': 0x9f,
}

/** Repairs UTF-8 text that was read as Latin-1 / Windows-1252 ("fiancÃ©e" → "fiancée", "donâ€™t" → "don’t"). */
export function fixMojibake(text: string): string {
  if (!/[ÃÂâ][\u0080-ÿ€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/.test(text)) return text
  const bytes: number[] = []
  for (const ch of text) {
    const code = ch.charCodeAt(0)
    if (code < 0x100) bytes.push(code)
    else if (ch in cp1252) bytes.push(cp1252[ch])
    else return text // a real non-Latin character: the text is not mojibake
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes))
  } catch {
    return text
  }
}

/** Decodes a subtitle file: UTF-8 when valid, otherwise Windows-1252 (common for older .srt files). */
export function decodeSubtitle(buffer: ArrayBuffer): string {
  try {
    return fixMojibake(new TextDecoder('utf-8', { fatal: true }).decode(buffer)).replace(/^\uFEFF/, '')
  } catch {
    return new TextDecoder('windows-1252').decode(buffer)
  }
}

const timeRe = /(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})\s*-->/

function seconds(m: RegExpMatchArray): number {
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4].padEnd(3, '0')) / 1000
}

/** Removes formatting, speaker labels and sound cues from one cue's text. */
export function cleanCue(text: string): string {
  return text
    .replace(/<[^>]+>/g, '') // <i>…</i>
    .replace(/\{[^}]*\}/g, '') // {\an8}
    .replace(/\([^)]*\)|\[[^\]]*\]/g, '') // ( sighs ) [laughs]
    .replace(/♪[^♪]*♪?/g, '') // song lyrics
    .split('\n')
    .map((l) => l.replace(/^\s*-\s*/, '').replace(/^\s*[A-Z][A-Z0-9 .'’-]{1,30}:\s*/, '').trim()) // "MAN:", "- Hi"
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Parses .srt text into cues (cleaned, in order). Also accepts text pasted from a chat, where "-->" may be escaped. */
export function parseSrt(raw: string): SubtitleLine[] {
  const text = fixMojibake(raw).replace(/\r/g, '').replace(/--&gt;/g, '-->').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&')
  const cues: SubtitleLine[] = []
  for (const block of text.split(/\n\s*\n/)) {
    const lines = block.split('\n').filter((l) => l.trim())
    const ti = lines.findIndex((l) => timeRe.test(l))
    if (ti < 0) continue
    const body = cleanCue(lines.slice(ti + 1).join('\n'))
    if (body && /[a-z]/i.test(body)) cues.push({ text: body, start: seconds(lines[ti].match(timeRe)!) })
  }
  return cues
}

/** Joins cues that continue a sentence ("the story of how" + "I met your mother.") into one line. */
export function joinSentences(cues: SubtitleLine[], maxLength = 220): SubtitleLine[] {
  const out: SubtitleLine[] = []
  let current: SubtitleLine | null = null
  for (const cue of cues) {
    if (current) current = { text: `${current.text} ${cue.text}`, start: current.start }
    else current = { ...cue }
    if (/[.!?…"”]$/.test(current.text) || current.text.length >= maxLength) {
      out.push(current)
      current = null
    }
  }
  if (current) out.push(current)
  return out.map((l) => ({ ...l, text: l.text.replace(/\.{3,}\s*\.{3,}/g, '…').replace(/\s+([,.!?])/g, '$1') }))
}

export interface EpisodeGuess {
  series: string
  season: number
  episode: number
  title?: string
}

const releaseTag = /\b(\d{3,4}p|[xh]\.?26[45]|hevc|web(-?dl|rip)?|blu-?ray|brrip|hdtv|dvdrip|aac\d?|ac3|proper|repack|amzn|nf)\b/i

/**
 * Guesses series, season, episode and title from a file name, e.g.
 * "Some Show S01E02 The Title (1080p x265).srt", "Some.Show.S01E02.720p.srt" or "some show 1x02.srt".
 */
export function guessEpisode(fileName: string): EpisodeGuess {
  let name = fileName.replace(/\.[a-z0-9]{2,4}$/i, '')
  // Dot- or underscore-separated names ("Some.Show.S01E02"); names with spaces keep their dots ("2 A.M.").
  name = name.includes(' ') ? name.replace(/_/g, ' ') : name.replace(/[._]+/g, ' ')
  const title = (s: string) => s.trim().replace(/\s+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || 'Minha série'
  const m = name.match(/^(.*?)[\s-]*(?:s(\d{1,2})\s*e(\d{1,3})|(\d{1,2})x(\d{1,3}))(.*)$/i)
  if (!m) return { series: title(name), season: 1, episode: 1 }
  let rest = m[6].replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
  const tag = rest.search(releaseTag)
  if (tag >= 0) rest = rest.slice(0, tag)
  rest = rest.replace(/^[\s.-]+|[\s-]+$/g, '').replace(/\s+/g, ' ')
  return {
    series: title(m[1].replace(/[\s-]+$/, '')),
    season: Number(m[2] ?? m[4]),
    episode: Number(m[3] ?? m[5]),
    ...(rest ? { title: rest } : {}),
  }
}
