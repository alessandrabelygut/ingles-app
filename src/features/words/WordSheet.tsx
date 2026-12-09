import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { expressions, kindLabelPt } from '../../content/expressions'
import { translationOf } from '../../content/translate'
import { explainWord } from '../../core/words/explain'
import {
  expressionForSelection, expressionsAt, findExpressions, passageText, tokenize, usageNotes,
  type ExpressionMatch, type Token,
} from '../../core/words/expressions'
import { db } from '../../db/schema'
import { saveWord, wordId, type NewWord } from '../../db/words'
import { useLexicon } from './useLexicon'
import { SpeakIcon } from '../../components/Listen'
import { GoogleTranslateLink, TranslationToggle } from '../../components/Translation'

const panel = 'flex flex-col gap-2 rounded-2xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-950 dark:ring-slate-800'
const input = 'min-h-12 rounded-2xl bg-white px-4 ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:bg-slate-950 dark:ring-slate-700'

/**
 * Bottom sheet for a tapped word: meaning, the expressions it belongs to, and a way to widen the
 * selection to a passage ("carried out by"). Words and passages can be saved to "Minhas palavras".
 */
export function WordSheet({ sentence, index, origin, sentencePt, onClose }: { sentence: string; index: number; origin?: string; sentencePt?: string; onClose: () => void }) {
  const lexicon = useLexicon()
  const tokens = useMemo(() => tokenize(lexicon, sentence), [lexicon, sentence])
  const matches = useMemo(() => findExpressions(lexicon, expressions, tokens), [lexicon, tokens])
  const [[start, end], setRange] = useState<[number, number]>([index, index])
  const single = start === end
  const shown = single ? tokens[start].norm : passageText(tokens, start, end)
  const pt = sentencePt ?? translationOf(sentence)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const pickTo = (j: number) => setRange(j === index ? [index, index] : [Math.min(index, j), Math.max(index, j)])
  const base: Pick<NewWord, 'sentence' | 'sentencePt' | 'origin' | 'source'> = { sentence, sentencePt: pt, origin, source: 'tap' }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/50" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-label={`${single ? 'Palavra' : 'Trecho'}: ${shown}`} onClick={(e) => e.stopPropagation()}
        className="animate-pop flex max-h-[88dvh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-t-3xl bg-slate-50 p-5 pb-8 text-slate-900 shadow-2xl dark:bg-slate-900 dark:text-slate-100">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-700 dark:text-indigo-300">{single ? 'Palavra' : 'Trecho'}</p>
            <p className="text-3xl font-black break-words">{shown}</p>
          </div>
          <div className="flex gap-2">
            <SpeakIcon text={shown} />
            <button type="button" onClick={onClose} aria-label="Fechar" className="flex size-10 items-center justify-center rounded-full text-2xl hover:bg-slate-200 dark:hover:bg-slate-800">×</button>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-sm text-slate-600 dark:text-slate-400">Para um trecho, toque onde ele termina (ou use os botões):</p>
          <p className="text-lg leading-loose">
            {tokens.map((t, j) => {
              const on = j >= start && j <= end
              return (
                <span key={j}>
                  <button type="button" onClick={() => pickTo(j)} aria-pressed={on}
                    className={`rounded-md px-0.5 ${on ? 'bg-indigo-200 font-bold text-slate-950 dark:bg-indigo-800 dark:text-slate-50' : 'hover:bg-slate-200 dark:hover:bg-slate-800'}`}>
                    {t.raw}
                  </button>{' '}
                </span>
              )
            })}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={start === 0} onClick={() => setRange([start - 1, end])} className="min-h-11 rounded-xl bg-white px-3 text-sm font-bold ring-1 ring-slate-300 disabled:opacity-40 dark:bg-slate-950 dark:ring-slate-700">+ palavra antes</button>
            <button type="button" disabled={end === tokens.length - 1} onClick={() => setRange([start, end + 1])} className="min-h-11 rounded-xl bg-white px-3 text-sm font-bold ring-1 ring-slate-300 disabled:opacity-40 dark:bg-slate-950 dark:ring-slate-700">+ palavra depois</button>
            {!single && <button type="button" onClick={() => setRange([index, index])} className="min-h-11 rounded-xl px-3 text-sm font-bold text-slate-700 ring-1 ring-slate-300 dark:text-slate-300 dark:ring-slate-700">Só uma palavra</button>}
          </div>
        </div>

        {single ? (
          <WordPanel key={start} token={tokens[start]} mine={Boolean(tokens[start].found && lexicon.learner?.has(tokens[start].found!.lemma))} part={expressionsAt(matches, start)} onPick={(m) => setRange([m.start, m.end])} base={base} onClose={onClose} />
        ) : (
          <PassagePanel key={`${start}-${end}`} tokens={tokens} start={start} end={end} match={expressionForSelection(matches, start, end)} base={base} onClose={onClose} />
        )}

        <div className="flex flex-col gap-1 border-t border-slate-200 pt-3 dark:border-slate-800">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-600 dark:text-slate-400">Frase inteira</p>
          <TranslationToggle en={sentence} pt={pt} online />
        </div>
      </section>
    </div>
  )
}

type Base = Pick<NewWord, 'sentence' | 'sentencePt' | 'origin' | 'source'>

function WordPanel({ token, mine, part, onPick, base, onClose }: { token: Token; mine: boolean; part: ExpressionMatch[]; onPick: (m: ExpressionMatch) => void; base: Base; onClose: () => void }) {
  const found = token.found
  const lemma = found && found.form !== 'contraction' ? found.lemma : token.norm
  const [manualPt, setManualPt] = useState('')
  const [isVerb, setIsVerb] = useState(false)
  const save = () => saveWord({ ...base, term: token.norm, lemma, translationPt: found?.pt ?? manualPt.trim(), isVerb: found ? Boolean(found.verb) : isVerb })
  return (
    <>
      {part.map((m) => (
        <button key={m.entry.id} type="button" onClick={() => onPick(m)}
          className="flex min-h-12 items-center justify-between gap-3 rounded-2xl bg-indigo-100 px-4 py-2 text-left text-indigo-950 ring-1 ring-indigo-300 dark:bg-indigo-950 dark:text-indigo-50 dark:ring-indigo-800">
          <span><span className="text-sm">Faz parte de:</span> <strong>{m.entry.en}</strong> <span className="text-sm">({m.entry.pt})</span></span>
          <span aria-hidden className="font-black">→</span>
        </button>
      ))}
      {found ? (
        <div className={panel}>
          {mine && <p className="text-xs font-bold uppercase tracking-widest text-emerald-800 dark:text-emerald-300">📒 Do seu banco de palavras</p>}
          {explainWord(found).map((line) => <p key={line}>{line}</p>)}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <p><strong>“{token.norm}”</strong> não está no dicionário do app. Guarde a palavra: ela entra no seu banco de palavras e o app passa a reconhecê-la em todas as frases.</p>
          <input value={manualPt} onChange={(e) => setManualPt(e.target.value)} placeholder="tradução (opcional)" aria-label="Tradução da palavra" className={input} />
          <label className="flex min-h-11 items-center gap-3">
            <input type="checkbox" checked={isVerb} onChange={(e) => setIsVerb(e.target.checked)} className="size-5 accent-indigo-700" />
            <span>É um verbo</span>
          </label>
          <GoogleTranslateLink text={token.norm} />
        </div>
      )}
      <SaveArea id={wordId(lemma)} onSave={save} disabled={false} onClose={onClose}
        label={found ? undefined : manualPt.trim() ? '📒 Guardar palavra nova' : '📒 Guardar para traduzir depois'} />
    </>
  )
}

function PassagePanel({ tokens, start, end, match, base, onClose }: { tokens: Token[]; start: number; end: number; match: ExpressionMatch | null; base: Base; onClose: () => void }) {
  const passage = passageText(tokens, start, end)
  const entry = match?.entry
  const lemma = entry ? entry.en : passage.toLowerCase()
  const [manualPt, setManualPt] = useState('')
  const notes = match ? usageNotes(tokens, match) : []
  const gloss = tokens.slice(start, end + 1).filter((t) => t.norm)
  const save = () =>
    saveWord({ ...base, term: passage, lemma, translationPt: entry?.pt ?? manualPt.trim(), isVerb: entry?.kind === 'phrasal', kind: 'expression', expressionId: entry?.id })

  return (
    <>
      {entry ? (
        <div className={panel}>
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-700 dark:text-indigo-300">{kindLabelPt[entry.kind]}</p>
          {passage.toLowerCase() !== entry.en && <p>O trecho “{passage}” contém <strong>{entry.en}</strong>.</p>}
          <p className="text-xl"><strong>{entry.en}</strong> = {entry.pt}</p>
          <p>{entry.explanationPt}</p>
          {notes.map((n) => <p key={n} className="rounded-xl bg-indigo-50 p-3 text-indigo-950 dark:bg-indigo-950 dark:text-indigo-50">{n}</p>)}
          <p className="pt-1 text-xs font-bold uppercase tracking-widest text-slate-600 dark:text-slate-400">Exemplo</p>
          <p>{entry.examples[0].en}</p>
          <p className="text-slate-600 dark:text-slate-400">🇧🇷 {entry.examples[0].pt}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <p>Esse trecho não está no banco de expressões do app. Veja palavra por palavra e, se quiser, escreva a tradução no contexto:</p>
          <input value={manualPt} onChange={(e) => setManualPt(e.target.value)} placeholder="tradução do trecho" aria-label="Tradução do trecho" className={input} />
          <GoogleTranslateLink text={passage} label="Traduzir o trecho no Google (online)" />
        </div>
      )}
      <details className="rounded-2xl bg-white p-3 ring-1 ring-slate-200 dark:bg-slate-950 dark:ring-slate-800" open={!entry}>
        <summary className="min-h-8 cursor-pointer font-bold">Palavra por palavra</summary>
        <ul className="mt-2 flex flex-col gap-1 text-sm">
          {gloss.map((t, k) => <li key={k}><strong>{t.norm}</strong>: {t.found?.pt ?? '—'}</li>)}
        </ul>
      </details>
      <SaveArea id={wordId(lemma)} onSave={save} disabled={!entry && !manualPt.trim()} onClose={onClose} label="⭐ Salvar trecho" />
    </>
  )
}

function SaveArea({ id, onSave, disabled, onClose, label }: { id: string; onSave: () => Promise<unknown>; disabled: boolean; onClose: () => void; label?: string }) {
  label ??= '⭐ Salvar em Minhas palavras'
  const saved = useLiveQuery(() => db.myWords.get(id), [id])
  const [justSaved, setJustSaved] = useState(false)
  const [error, setError] = useState('')
  const run = async () => {
    try {
      setError('')
      await onSave()
      setJustSaved(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }
  return (
    <>
      {saved && !justSaved && <p className="text-sm text-slate-600 dark:text-slate-400">Já está em Minhas palavras.</p>}
      {justSaved && (
        <p className="font-bold text-emerald-700 dark:text-emerald-400" role="status">
          {saved && !saved.translationPt.trim() ? 'Guardada! Abra o card para escrever a tradução quando descobrir.' : 'Salvo! Vai aparecer na sua revisão.'}
        </p>
      )}
      {saved ? (
        <Link to={`/palavra/${encodeURIComponent(id)}`} onClick={onClose}
          className="flex min-h-14 items-center justify-center rounded-2xl bg-indigo-700 text-lg font-extrabold text-white dark:bg-indigo-500 dark:text-slate-950">
          Abrir card
        </Link>
      ) : (
        <button type="button" disabled={disabled} onClick={run}
          className="min-h-14 rounded-2xl bg-indigo-700 px-3 text-lg font-extrabold text-white disabled:opacity-40 dark:bg-indigo-500 dark:text-slate-950">
          {label}
        </button>
      )}
      {error && <p role="alert" className="text-sm font-bold text-rose-800 dark:text-rose-300">Não consegui salvar neste aparelho: {error}</p>}
      {!saved && disabled && (
        <p className="text-center text-sm font-bold text-slate-700 dark:text-slate-300">Escreva a tradução acima para liberar o botão Salvar.</p>
      )}
    </>
  )
}
