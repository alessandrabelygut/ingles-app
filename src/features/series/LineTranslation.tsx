import { useState } from 'react'
import { saveLineTranslation } from '../../db/words'
import { GoogleTranslateLink } from '../../components/Translation'

/**
 * Translation of one subtitle line. Real subtitles have no translation in the app, so the learner
 * can open Google Tradutor (online) and keep her own translation on the device.
 */
export function LineTranslation({ episodeId, line, text, saved }: { episodeId: string; line: number; text: string; saved?: string }) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(saved ?? '')

  if (!open)
    return (
      <button type="button" onClick={() => { setOpen(true); setEditing(!saved) }}
        className="inline-flex min-h-10 items-center self-start text-sm font-bold text-indigo-700 underline underline-offset-4 dark:text-indigo-300">
        {saved ? 'Ver minha tradução' : 'Traduzir esta fala'}
      </button>
    )

  if (!editing && saved)
    return (
      <p className="text-base text-slate-600 dark:text-slate-400">
        <span aria-hidden>🇧🇷 </span>{saved}{' '}
        <button type="button" onClick={() => setEditing(true)} className="text-sm font-bold text-indigo-700 underline underline-offset-4 dark:text-indigo-300">editar</button>{' '}
        <button type="button" onClick={() => setOpen(false)} className="text-sm font-bold text-indigo-700 underline underline-offset-4 dark:text-indigo-300">esconder</button>
      </p>
    )

  return (
    <form className="flex flex-col gap-2" onSubmit={async (e) => { e.preventDefault(); await saveLineTranslation(episodeId, line, value); setEditing(false); if (!value.trim()) setOpen(false) }}>
      <GoogleTranslateLink text={text} label="Ver no Google Tradutor (online)" />
      <label className="flex flex-col gap-1">
        <span className="text-sm text-slate-600 dark:text-slate-400">Sua tradução, no sentido da cena (fica só no aparelho):</span>
        <textarea value={value} onChange={(e) => setValue(e.target.value)} rows={2}
          className="rounded-2xl bg-white px-4 py-2 text-base ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:bg-slate-950 dark:ring-slate-700" />
      </label>
      <div className="flex gap-2">
        <button type="submit" className="min-h-11 flex-1 rounded-xl bg-indigo-700 font-extrabold text-white dark:bg-indigo-500 dark:text-slate-950">Salvar</button>
        <button type="button" onClick={() => { setValue(saved ?? ''); setEditing(false); setOpen(Boolean(saved)) }} className="min-h-11 rounded-xl px-4 font-bold ring-1 ring-slate-300 dark:ring-slate-700">Cancelar</button>
      </div>
    </form>
  )
}
