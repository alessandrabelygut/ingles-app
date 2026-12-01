/** A mission counts only with an answer (audio or text) and the whole self-check list ticked. */
export function canCompleteMission(checklist: boolean[], hasAudio: boolean, text: string): boolean {
  return checklist.length > 0 && checklist.every(Boolean) && (hasAudio || text.trim().length > 0)
}

/** Which target words appear in the typed answer (case-insensitive, ignores "..." and "?" in targets). */
export function usedTargets(targets: string[], text: string): string[] {
  const t = text.toLowerCase()
  return targets.filter((target) => {
    const clean = target.toLowerCase().replace(/\.\.\.|\?/g, '').trim()
    return clean.length > 0 && t.includes(clean)
  })
}
