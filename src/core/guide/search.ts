// Offline search for the grammar guide and glossary. Accent- and case-insensitive.

export function fold(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

/** Keeps items where every word of the query appears in at least one of the given fields. */
export function search<T>(items: T[], query: string, fields: (item: T) => string[]): T[] {
  const terms = fold(query).split(/\s+/).filter(Boolean)
  if (terms.length === 0) return items
  return items.filter((item) => {
    const hay = fold(fields(item).join(' '))
    return terms.every((t) => hay.includes(t))
  })
}
