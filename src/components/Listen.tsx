import { useEffect, useRef, useState } from 'react'
import { speak, speakAll, speechAvailable } from '../core/speech'
import { loadSettings } from '../settings'

/** Small round "listen" button for one sentence. */
export function SpeakIcon({ text, label = 'Ouvir' }: { text: string; label?: string }) {
  if (!speechAvailable()) return null
  return (
    <button type="button" aria-label={`${label}: ${text}`} onClick={() => speak(text, loadSettings().voice)}
      className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-lg text-indigo-900 hover:bg-indigo-200 dark:bg-indigo-950 dark:text-indigo-100">
      <span aria-hidden>🔊</span>
    </button>
  )
}

/** Reads every sentence in a row; tap again to stop. */
export function ListenAllButton({ texts, label = 'Ouvir todas' }: { texts: string[]; label?: string }) {
  const [playing, setPlaying] = useState(false)
  const stop = useRef<(() => void) | null>(null)
  useEffect(() => () => stop.current?.(), [])
  if (!speechAvailable() || texts.length === 0) return null
  return (
    <button type="button" aria-pressed={playing}
      onClick={() => {
        if (playing) { stop.current?.(); return }
        setPlaying(true)
        stop.current = speakAll(texts, loadSettings().voice, () => { setPlaying(false); stop.current = null })
      }}
      className="inline-flex min-h-12 shrink-0 items-center gap-2 whitespace-nowrap rounded-2xl bg-slate-900 px-4 font-extrabold text-slate-50 hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white">
      <span aria-hidden>{playing ? '⏹' : '▶'}</span> {playing ? 'Parar' : label}
    </button>
  )
}
