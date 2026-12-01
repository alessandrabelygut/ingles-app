import { useState } from 'react'
import type { GapExercise } from '../core/words/tenses'
import { SpeakIcon } from './Listen'

function same(a: string, b: string) {
  const n = (s: string) => s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z' ]/g, '').replace(/\s+/g, ' ').trim()
  return n(a) === n(b)
}

/** One fill-in-the-gap exercise per screen, with the answer and the full sentence after each try. */
export function GapPractice({ exercises, onClose }: { exercises: GapExercise[]; onClose: () => void }) {
  const [i, setI] = useState(0)
  const [value, setValue] = useState('')
  const [result, setResult] = useState<boolean | null>(null)
  const [right, setRight] = useState(0)
  const ex = exercises[i]

  if (!ex) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-3xl bg-white p-6 text-center ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
        <p className="text-5xl" aria-hidden>🎉</p>
        <p className="text-xl font-black">Você acertou {right} de {exercises.length}.</p>
        <button type="button" onClick={onClose} className="min-h-14 w-full rounded-2xl bg-indigo-700 text-lg font-extrabold text-white dark:bg-indigo-500 dark:text-slate-950">Fechar</button>
      </div>
    )
  }

  return (
    <form className="flex flex-col gap-4 rounded-3xl bg-white p-5 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800"
      onSubmit={(e) => {
        e.preventDefault()
        if (result !== null) {
          setI(i + 1); setValue(''); setResult(null)
          return
        }
        const ok = same(value, ex.answer)
        setResult(ok)
        if (ok) setRight(right + 1)
      }}>
      <div className="flex items-center justify-between text-sm font-bold text-slate-600 dark:text-slate-400">
        <span>Preencha a lacuna</span>
        <span>{i + 1} de {exercises.length}</span>
      </div>
      {ex.hint && <p className="self-start rounded-full bg-indigo-100 px-3 py-1 text-sm font-bold text-indigo-900 dark:bg-indigo-950 dark:text-indigo-100">{ex.hint}</p>}
      <p className="text-xl font-semibold leading-snug">{ex.gapped}</p>
      <input autoFocus autoCapitalize="off" autoCorrect="off" spellCheck={false} value={value} disabled={result !== null}
        onChange={(e) => setValue(e.target.value)} aria-label="Sua resposta"
        className="min-h-14 rounded-2xl bg-slate-50 px-4 text-lg ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:bg-slate-950 dark:ring-slate-700" />
      {result !== null && (
        <div role="status" className={`flex items-start gap-3 rounded-2xl p-4 ${result ? 'animate-pop bg-emerald-100 text-emerald-950 dark:bg-emerald-900 dark:text-emerald-50' : 'bg-rose-100 text-rose-950 dark:bg-rose-900 dark:text-rose-50'}`}>
          <div className="flex-1">
            <p className="font-bold">{result ? 'Isso aí!' : <>Resposta: <strong>{ex.answer}</strong></>}</p>
            <p>{ex.full}</p>
          </div>
          <SpeakIcon text={ex.full} />
        </div>
      )}
      <button type="submit" disabled={result === null && !value.trim()}
        className="min-h-14 rounded-2xl bg-indigo-700 text-lg font-extrabold text-white disabled:opacity-40 dark:bg-indigo-500 dark:text-slate-950">
        {result === null ? 'Verificar' : 'Próxima'}
      </button>
      <button type="button" onClick={onClose} className="text-sm font-bold text-slate-600 underline dark:text-slate-400">Sair da prática</button>
    </form>
  )
}
