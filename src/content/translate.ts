import translations from './translations.json'
import dialogues from './dialogues.json'
import phrasebook from './phrasebook.json'
import expressions from './expressions.json'

/** Key used to match an English sentence with its translation (case, punctuation and spacing ignored). */
export function sentenceKey(en: string): string {
  return en.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim()
}

let map: Map<string, string> | null = null

/** Hand-written Portuguese translation of an app sentence, when there is one. */
export function translationOf(en: string): string | undefined {
  if (!map) {
    map = new Map(Object.entries(translations as Record<string, string>))
    for (const d of dialogues) for (const l of d.lines) map.set(sentenceKey(l.text), l.pt)
    for (const p of phrasebook) map.set(sentenceKey(p.en), p.pt[0].charAt(0).toUpperCase() + p.pt[0].slice(1) + '.')
    for (const x of expressions) for (const ex of x.examples) map.set(sentenceKey(ex.en), ex.pt)
  }
  return map.get(sentenceKey(en))
}

/** Google Tradutor page for an English text (opens outside the app; needs internet). */
export function googleTranslateUrl(en: string): string {
  return `https://translate.google.com/?sl=en&tl=pt&op=translate&text=${encodeURIComponent(en)}`
}
