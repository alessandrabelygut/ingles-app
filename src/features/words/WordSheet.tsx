import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { lexicon } from '../../content/lexicon'
import { explainWord } from '../../core/words/explain'
import { lookup, normalizeWord } from '../../core/words/lexicon'
import { db } from '../../db/schema'
import { saveWord, wordId } from '../../db/words'
import { SpeakIcon } from '../../components/Listen'

/** Bottom sheet with the meaning of a tapped word and a button to save it to "Minhas palavras". */
export function WordSheet({ word, previous, sentence, origin, onClose }: { word: string; previous?: string; sentence: string; origin?: string; onClose: () => void }) {
  const found = useMemo(() => lookup(lexicon, word, previous), [word, previous])
  const surface = normalizeWord(word)
  const lemma = found && found.form !== 'contraction' ? found.lemma : surface
  const id = wordId(lemma)
  const saved = useLiveQuery(() => db.myWords.get(id), [id])
  const [manualPt, setManualPt] = useState('')
  const [justSaved, setJustSaved] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const save = async () => {
    await saveWord({
      term: surface,
      lemma,
      translationPt: found?.pt ?? manualPt.trim(),
      sentence,
      isVerb: Boolean(found?.verb),
      source: 'tap',
      origin,
    })
    setJustSaved(true)
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/50" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-label={`Palavra: ${surface}`} onClick={(e) => e.stopPropagation()}
        className="animate-pop flex max-h-[85dvh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-t-3xl bg-slate-50 p-5 pb-8 text-slate-900 shadow-2xl dark:bg-slate-900 dark:text-slate-100">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-700 dark:text-indigo-300">Palavra</p>
            <p className="text-3xl font-black">{surface}</p>
          </div>
          <div className="flex gap-2">
            <SpeakIcon text={surface} />
            <button type="button" onClick={onClose} aria-label="Fechar" className="flex size-10 items-center justify-center rounded-full text-2xl hover:bg-slate-200 dark:hover:bg-slate-800">×</button>
          </div>
        </div>

        {found ? (
          <div className="flex flex-col gap-2 rounded-2xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-950 dark:ring-slate-800">
            {explainWord(found).map((line) => <p key={line}>{line}</p>)}
          </div>
        ) : (
          <label className="flex flex-col gap-2">
            <span>Essa palavra não está no dicionário do app. Se souber, escreva o significado:</span>
            <input value={manualPt} onChange={(e) => setManualPt(e.target.value)} placeholder="tradução (opcional)"
              className="min-h-12 rounded-2xl bg-white px-4 ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:bg-slate-950 dark:ring-slate-700" />
          </label>
        )}

        {saved && !justSaved && <p className="text-sm text-slate-600 dark:text-slate-400">Já está em Minhas palavras.</p>}
        {justSaved && <p className="font-bold text-emerald-700 dark:text-emerald-400" role="status">Salvo! Vai aparecer na sua revisão.</p>}
        {saved ? (
          <Link to={`/palavra/${encodeURIComponent(id)}`} onClick={onClose}
            className="flex min-h-14 items-center justify-center rounded-2xl bg-indigo-700 text-lg font-extrabold text-white dark:bg-indigo-500 dark:text-slate-950">
            Abrir card da palavra
          </Link>
        ) : (
          <button type="button" onClick={save} disabled={!found && !manualPt.trim()}
            className="min-h-14 rounded-2xl bg-indigo-700 text-lg font-extrabold text-white disabled:opacity-40 dark:bg-indigo-500 dark:text-slate-950">
            ⭐ Salvar em Minhas palavras
          </button>
        )}
      </section>
    </div>
  )
}
