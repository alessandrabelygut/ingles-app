import { useState } from 'react'
import { googleTranslateUrl, translationOf } from '../content/translate'

export function GoogleTranslateLink({ text, label = 'Traduzir no Google (online)' }: { text: string; label?: string }) {
  return (
    <a href={googleTranslateUrl(text)} target="_blank" rel="noreferrer noopener"
      className="inline-flex min-h-10 items-center text-sm font-bold text-indigo-700 underline underline-offset-4 dark:text-indigo-300">
      {label} ↗
    </a>
  )
}

/**
 * "Ver tradução" button under an English sentence. Shows the app's hand-written Portuguese
 * translation (or `pt` when given). With `online`, sentences without one get a Google Tradutor link.
 */
export function TranslationToggle({ en, pt, online = false, open: startOpen = false, tone = 'default' }: { en: string; pt?: string; online?: boolean; open?: boolean; tone?: 'default' | 'inherit' }) {
  const [open, setOpen] = useState(startOpen)
  const text = pt ?? translationOf(en)
  const muted = tone === 'inherit' ? '' : 'text-slate-600 dark:text-slate-400'
  const link = tone === 'inherit' ? '' : 'text-indigo-700 dark:text-indigo-300'
  if (!text) return online ? <GoogleTranslateLink text={en} label="Ver tradução no Google (online)" /> : null
  if (open)
    return (
      <p className={`text-base ${muted}`}>
        <span className="sr-only">Tradução: </span>
        <span aria-hidden>🇧🇷 </span>
        {text}{' '}
        <button type="button" onClick={() => setOpen(false)} className={`text-sm font-bold underline underline-offset-4 ${link}`}>esconder</button>
      </p>
    )
  return (
    <button type="button" onClick={() => setOpen(true)} aria-expanded={false}
      className={`inline-flex min-h-10 items-center self-start text-sm font-bold underline underline-offset-4 ${link}`}>
      Ver tradução
    </button>
  )
}
