import { joinSentences, parseSrt } from '../core/series/srt'
import { db, type AppDB, type EpisodeRecord } from './schema'

export function episodeId(series: string, season: number, episode: number) {
  return `${series.trim()}|${season}|${episode}`
}

/** Parses subtitle text and stores the episode on the device. Re-importing the same episode replaces it. */
export async function importEpisode(
  meta: { series: string; season: number; episode: number; title?: string },
  subtitleText: string,
  now = Date.now(),
  database: AppDB = db,
): Promise<EpisodeRecord> {
  const lines = joinSentences(parseSrt(subtitleText))
  if (lines.length === 0) throw new Error('Não encontrei falas nesse texto. Confira se é uma legenda .srt.')
  const id = episodeId(meta.series, meta.season, meta.episode)
  const prev = await database.episodes.get(id)
  const record: EpisodeRecord = { id, ...meta, series: meta.series.trim(), lines, position: prev?.position ?? 0, importedAt: now }
  await database.episodes.put(record)
  return record
}
