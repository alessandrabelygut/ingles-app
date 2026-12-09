import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { lexicon as builtIn } from '../../content/lexicon'
import { lookup, spellingSuggestions } from '../../core/words/lexicon'
import { tenseSentences } from '../../core/words/tenses'
import { sentencesWith } from '../../content/sentences'
import { expressions, kindLabelPt } from '../../content/expressions'
import { translationOf } from '../../content/translate'
import { GoogleTranslateLink } from '../../components/Translation'
import { expressionForSelection, findExpressions, tokenize } from '../../core/words/expressions'
import { db, type MyWordRecord } from '../../db/schema'
import { importLearnerWords, saveWord, wordId } from '../../db/words'
import { newWords, newWordsFile, parseNewWordsFile } from '../../core/words/learnerWords'
import { useLexicon } from './useLexicon'

/** "Minhas palavras": words saved from sentences or typed by hand. */
export function MyWordsScreen() {
  const words = useLiveQuery(() => db.myWords.orderBy('createdAt').reverse().toArray(), [])
  const [adding, setAdding] = useState(false)
  const [filter, setFilter] = useState('')
  const fresh = useMemo(() => new Set(newWords(builtIn, words ?? []).map((w) => w.id)), [words])
  const shown = (words ?? []).filter((w) => !filter || `${w.term} ${w.lemma} ${w.translationPt}`.toLowerCase().includes(filter.toLowerCase()))

  return (
    <main className="flex flex-col gap-5">
      <Link to="/" className="text-sm font-bold text-indigo-700 underline dark:text-indigo-300">← Início</Link>
      <header>
        <h1 className="text-3xl font-black">Minhas palavras</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-400">Toque em qualquer palavra de uma frase no app para ver a tradução e salvar aqui. Cada palavra vira um card na sua revisão.</p>
      </header>
      {adding ? <AddWordForm onDone={() => setAdding(false)} /> : (
        <button type="button" onClick={() => setAdding(true)} className="min-h-14 rounded-2xl bg-indigo-700 text-lg font-extrabold text-white dark:bg-indigo-500 dark:text-slate-950">+ Adicionar palavra do dia a dia</button>
      )}
      {words && words.length > 4 && (
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Buscar nas suas palavras" aria-label="Buscar nas suas palavras"
          className="min-h-12 rounded-2xl bg-white px-4 ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:bg-slate-900 dark:ring-slate-700" />
      )}
      {words?.length === 0 && (
        <p className="rounded-3xl bg-white p-5 text-center ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">Nenhuma palavra ainda. Que tal tocar numa palavra que você não conhece na próxima lição?</p>
      )}
      <ul className="flex flex-col gap-2">
        {shown.map((w) => (
          <li key={w.id}>
            <Link to={`/palavra/${encodeURIComponent(w.id)}`} className="flex min-h-16 items-center gap-3 rounded-2xl bg-white px-4 py-3 ring-1 ring-slate-200 hover:ring-indigo-400 dark:bg-slate-900 dark:ring-slate-800">
              <span className="flex-1">
                <span className="block text-lg font-extrabold">{w.isVerb || w.kind === 'expression' ? w.lemma : w.term}</span>
                <span className="block text-sm text-slate-600 dark:text-slate-400">{w.translationPt || 'sem tradução ainda'}</span>
              </span>
              {fresh.has(w.id) && <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100" title="Não está no dicionário do app">nova</span>}
              {w.kind === 'expression' ? <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-900 dark:bg-indigo-950 dark:text-indigo-100">{w.isVerb ? 'phrasal verb' : 'expressão'}</span>
                : w.isVerb && <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-900 dark:bg-indigo-950 dark:text-indigo-100">verbo</span>}
              <span aria-hidden className="text-slate-400">›</span>
            </Link>
          </li>
        ))}
      </ul>
      {words && <NewWordsBank words={words} fresh={fresh} />}
      <p className="text-center text-sm text-slate-600 dark:text-slate-400">🔒 Suas palavras ficam salvas só neste aparelho e continuam aqui quando o app é atualizado.</p>
    </main>
  )
}

/**
 * "Meu banco de palavras": words the app's dictionary did not know. They already work on this device;
 * the exported file lets them go into the app's dictionary in the next version (or move to another device).
 */
function NewWordsBank({ words, fresh }: { words: MyWordRecord[]; fresh: Set<string> }) {
  const list = words.filter((w) => fresh.has(w.id))
  const pending = list.filter((w) => !w.translationPt.trim()).length
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const exportFile = () => {
    const data = newWordsFile(builtIn, list)
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `palavras-novas-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }
  const importFile = async (file: File) => {
    try {
      setError('')
      setMessage('')
      const added = await importLearnerWords(parseNewWordsFile(JSON.parse(await file.text())))
      setMessage(added === 0 ? 'Nenhuma palavra nova: você já tinha todas.' : added === 1 ? '1 palavra adicionada.' : `${added} palavras adicionadas.`)
    } catch (e) {
      setError(e instanceof SyntaxError ? 'Este arquivo não é uma lista de palavras novas do app.' : e instanceof Error ? e.message : String(e))
    }
  }
  return (
    <section aria-labelledby="bank-title" className="flex flex-col gap-3 rounded-3xl bg-white p-5 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <h2 id="bank-title" className="text-xl font-black">📒 Meu banco de palavras ({list.length})</h2>
      <p className="text-sm text-slate-700 dark:text-slate-300">
        Palavras que não estavam no dicionário do app. Quando você toca numa palavra desconhecida e guarda, ela entra aqui, e o app já passa a reconhecê-la em todas as frases deste aparelho.
      </p>
      {pending > 0 && <p className="text-sm font-bold text-amber-800 dark:text-amber-300">{pending === 1 ? '1 palavra está' : `${pending} palavras estão`} sem tradução. Abra a palavra para escrever o significado.</p>}
      <p className="text-sm text-slate-700 dark:text-slate-300">
        Exporte a lista e envie: na próxima atualização ela entra no dicionário oficial do app. O arquivo também serve para levar as palavras para outro aparelho.
      </p>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" disabled={list.length === 0} onClick={exportFile}
          className="min-h-12 rounded-2xl bg-white font-extrabold ring-1 ring-slate-300 disabled:opacity-40 dark:bg-slate-950 dark:ring-slate-700">⬇️ Exportar lista</button>
        <label className="flex min-h-12 cursor-pointer items-center justify-center rounded-2xl bg-white font-extrabold ring-1 ring-slate-300 focus-within:ring-2 focus-within:ring-indigo-600 dark:bg-slate-950 dark:ring-slate-700">
          ⬆️ Importar lista
          <input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void importFile(f); e.target.value = '' }} />
        </label>
      </div>
      {message && <p role="status" className="text-sm font-bold text-emerald-700 dark:text-emerald-400">{message}</p>}
      {error && <p role="alert" className="text-sm font-bold text-rose-800 dark:text-rose-300">{error}</p>}
    </section>
  )
}

function AddWordForm({ onDone }: { onDone: () => void }) {
  const navigate = useNavigate()
  const lexicon = useLexicon()
  const [term, setTerm] = useState('')
  const [pt, setPt] = useState('')
  const [sentence, setSentence] = useState('')
  const [error, setError] = useState('')
  const found = useMemo(() => (term.trim() && !term.trim().includes(' ') ? lookup(lexicon, term.trim()) : null), [lexicon, term])
  const suggestion = found && found.form !== 'contraction' ? found : null
  const multi = term.trim().includes(' ')
  const expr = useMemo(() => {
    if (!multi) return null
    const toks = tokenize(lexicon, term.trim())
    return expressionForSelection(findExpressions(lexicon, expressions, toks), 0, toks.length - 1)?.entry ?? null
  }, [lexicon, term, multi])
  const submit = async () => {
    const t = term.trim()
    if (!t) return
    if (multi) {
      const lemma = expr?.en ?? t.toLowerCase()
      const s = sentence.trim() || expr?.examples[0].en || sentencesWith(t)[0]
      await saveWord({ term: t.toLowerCase(), lemma, translationPt: pt.trim() || expr?.pt || '', sentence: s, sentencePt: s ? translationOf(s) : undefined, isVerb: expr?.kind === 'phrasal', kind: 'expression', expressionId: expr?.id, source: 'manual', origin: 'Dia a dia' })
      onDone()
      navigate(`/palavra/${encodeURIComponent(wordId(lemma))}`)
      return
    }
    const lemma = suggestion?.lemma ?? t.toLowerCase()
    // Without her own sentence, the review card still shows the word inside a real sentence.
    const example = suggestion?.verb
      ? tenseSentences(suggestion.verb).find((s) => s.tense === 'Simple Past')?.sentence
      : sentencesWith(t)[0]
    await saveWord({ term: t.toLowerCase(), lemma, translationPt: pt.trim() || suggestion?.pt || '', sentence: sentence.trim() || example, isVerb: Boolean(suggestion?.verb), source: 'manual', origin: 'Dia a dia' })
    onDone()
    navigate(`/palavra/${encodeURIComponent(wordId(lemma))}`)
  }
  const input = 'min-h-12 rounded-2xl bg-slate-50 px-4 ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:bg-slate-950 dark:ring-slate-700'
  return (
    <form className="flex flex-col gap-3 rounded-3xl bg-white p-5 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800"
      onSubmit={async (e) => {
        e.preventDefault()
        try {
          setError('')
          await submit()
        } catch (err) {
          setError(err instanceof Error ? err.message : String(err))
        }
      }}>
      <label className="flex flex-col gap-1">
        <span className="font-bold">Palavra ou expressão em inglês</span>
        <input autoFocus autoCapitalize="off" autoCorrect="off" spellCheck={false} value={term} onChange={(e) => setTerm(e.target.value)} className={input} placeholder="ex.: arrived, carry out, sore throat" />
      </label>
      {suggestion && <p className="text-sm text-slate-600 dark:text-slate-400">No dicionário: <strong>{suggestion.lemma}</strong> = {suggestion.pt}</p>}
      {expr && <p className="text-sm text-slate-600 dark:text-slate-400">{kindLabelPt[expr.kind]}: <strong>{expr.en}</strong> = {expr.pt}</p>}
      <label className="flex flex-col gap-1">
        <span className="font-bold">Tradução {suggestion || expr ? '(opcional)' : ''}</span>
        <input value={pt} onChange={(e) => setPt(e.target.value)} className={input} placeholder={suggestion?.pt ?? expr?.pt ?? 'em português'} />
      </label>
      {term.trim() && !suggestion && !expr && !pt.trim() && (
        <div className="flex flex-col gap-1 rounded-2xl bg-indigo-50 p-3 text-sm text-indigo-950 dark:bg-indigo-950 dark:text-indigo-50">
          {!multi && spellingSuggestions(lexicon, term).length > 0 && (
            <p className="flex flex-wrap items-center gap-2">
              Você quis dizer:
              {spellingSuggestions(lexicon, term).map((w) => (
                <button key={w} type="button" onClick={() => setTerm(w)} className="min-h-10 rounded-xl bg-white px-3 font-extrabold ring-1 ring-indigo-300 dark:bg-slate-900 dark:ring-indigo-800">{w}</button>
              ))}
            </p>
          )}
          <p><strong>“{term.trim()}”</strong> não está no dicionário do app. Se a escrita estiver certa, escreva a tradução para liberar o botão Salvar.</p>
          <GoogleTranslateLink text={term.trim()} label="Ver a tradução no Google (online)" />
        </div>
      )}
      <label className="flex flex-col gap-1">
        <span className="font-bold">Frase onde você viu (opcional)</span>
        <input value={sentence} onChange={(e) => setSentence(e.target.value)} className={input} placeholder="ex.: We arrived late." />
      </label>
      {error && <p role="alert" className="text-sm font-bold text-rose-800 dark:text-rose-300">Não consegui salvar neste aparelho: {error}</p>}
      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={onDone} className="min-h-14 rounded-2xl bg-white font-extrabold ring-1 ring-slate-300 dark:bg-slate-900 dark:ring-slate-700">Cancelar</button>
        <button type="submit" disabled={!term.trim() || (!suggestion && !expr && !pt.trim())} className="min-h-14 rounded-2xl bg-indigo-700 font-extrabold text-white disabled:opacity-40 dark:bg-indigo-500 dark:text-slate-950">Salvar</button>
      </div>
    </form>
  )
}
