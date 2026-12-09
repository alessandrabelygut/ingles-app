import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { lexicon } from '../../content/lexicon'
import { sentencesWith } from '../../content/sentences'
import { explainWord, verbNote } from '../../core/words/explain'
import { lookup, verbForms, type VerbEntry } from '../../core/words/lexicon'
import { gapExercises, tenseSentences, wordGapExercises } from '../../core/words/tenses'
import { db, type MyWordRecord } from '../../db/schema'
import { deleteWord, setWordTranslation } from '../../db/words'
import { GapPractice } from '../../components/GapPractice'
import { ListenAllButton, SpeakIcon } from '../../components/Listen'
import { TappableText } from '../../components/TappableText'
import { TranslationToggle } from '../../components/Translation'
import { ExpressionView } from './ExpressionView'

/** The card of a saved word: introduction, forms, sentences in every tense, gap practice. */
export function WordScreen() {
  const { wordId = '' } = useParams()
  const word = useLiveQuery(() => db.myWords.get(wordId), [wordId])
  if (word === undefined) return <p className="pt-10 text-center">Carregando…</p>
  if (!word) return <p className="pt-10 text-center">Palavra não encontrada. <Link to="/palavras" className="underline">Voltar</Link></p>
  if (word.kind === 'expression') return <ExpressionView key={word.id} word={word} />
  return <WordView key={word.id} word={word} />
}

function previousWord(sentence: string | undefined, term: string): string | undefined {
  if (!sentence) return undefined
  const toks = sentence.split(/\s+/)
  const i = toks.findIndex((t) => t.toLowerCase().replace(/[^a-z']/g, '') === term)
  return i > 0 ? toks[i - 1] : undefined
}

function WordView({ word }: { word: MyWordRecord }) {
  const navigate = useNavigate()
  const [practice, setPractice] = useState(false)
  const found = useMemo(() => lookup(lexicon, word.term, previousWord(word.sentence, word.term)), [word])
  const verb = useMemo<VerbEntry | undefined>(
    () => (word.isVerb ? (found?.verb ?? lexicon.verbs.get(word.lemma) ?? { v: word.lemma, pt: word.translationPt }) : undefined),
    [word, found],
  )
  const complement = word.complement ?? verb?.c ?? ''
  const tenses = useMemo(() => (verb ? tenseSentences(verb, complement) : []), [verb, complement])
  const examples = useMemo(() => (verb ? [] : sentencesWith(word.isVerb ? word.lemma : word.term, word.sentence ? [word.sentence] : [])), [verb, word])
  const exercises = useMemo(() => (verb ? gapExercises(verb, tenses) : wordGapExercises(word.term, examples)), [verb, tenses, word.term, examples])
  const intro = found && found.form !== 'contraction' ? explainWord(found) : word.translationPt.trim() ? [`“${word.term}” = ${word.translationPt}.`] : []
  const forms = verb ? verbForms(verb) : null

  return (
    <main className="flex flex-col gap-5">
      <Link to="/palavras" className="text-sm font-bold text-indigo-700 underline dark:text-indigo-300">← Minhas palavras</Link>

      <section className="rounded-3xl bg-slate-900 p-5 text-slate-50 shadow-lg dark:bg-slate-800">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-widest text-indigo-300">
          <span>{verb ? 'Verbo' : 'Palavra'}</span>
          {word.origin && <span className="truncate pl-3">de: {word.origin}</span>}
        </div>
        <div className="mt-1 flex items-center justify-between gap-3">
          <p className="text-4xl font-black break-words">{word.isVerb ? word.lemma : word.term}</p>
          <SpeakIcon text={word.isVerb ? word.lemma : word.term} />
        </div>
        <p className="text-lg text-slate-300">{word.translationPt}</p>
        <TranslationEditor word={word} />
        <div className="ticket-tear my-4" style={{ '--tear-color': 'var(--color-slate-600)' } as React.CSSProperties} aria-hidden />
        <div className="flex flex-col gap-1.5">{intro.map((l) => <p key={l}>{l}</p>)}</div>
      </section>

      {word.sentence && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-bold uppercase tracking-widest text-slate-600 dark:text-slate-400">Onde você viu</h2>
          <div className="flex flex-col gap-1 rounded-2xl bg-white p-4 text-lg ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
            <div className="flex items-start gap-3">
              <p className="flex-1"><TappableText text={word.sentence} origin={word.origin} sentencePt={word.sentencePt} /></p>
              <SpeakIcon text={word.sentence} />
            </div>
            <TranslationToggle en={word.sentence} pt={word.sentencePt} online />
          </div>
        </section>
      )}

      {forms && verb && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-bold uppercase tracking-widest text-slate-600 dark:text-slate-400">Formas do verbo</h2>
          <dl className="grid grid-cols-2 gap-2 text-center">
            {[['Base', forms.base], ['Passado', forms.past], ['Particípio', forms.pp], ['-ing', forms.ing], ['he / she / it', forms.third]].map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-white p-3 ring-1 ring-slate-200 last:col-span-2 dark:bg-slate-900 dark:ring-slate-800">
                <dt className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">{k}</dt>
                <dd className="text-lg font-extrabold">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-slate-600 dark:text-slate-400">{verbNote(verb)}</p>
        </section>
      )}

      {practice ? (
        <GapPractice exercises={exercises} onClose={() => setPractice(false)} />
      ) : exercises.length > 0 && (
        <button type="button" onClick={() => setPractice(true)} className="min-h-14 rounded-2xl bg-indigo-700 text-lg font-extrabold text-white dark:bg-indigo-500 dark:text-slate-950">
          ✏️ Praticar: preencher lacunas ({exercises.length})
        </button>
      )}

      {verb && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-black">Nos tempos verbais</h2>
            <ListenAllButton texts={tenses.map((t) => t.sentence)} />
          </div>
          <ComplementField word={word} fallback={verb.c ?? ''} />
          {(['B1', 'B2'] as const).map((level) => (
            <div key={level} className="flex flex-col gap-2">
              <h3 className="text-sm font-bold uppercase tracking-widest text-indigo-700 dark:text-indigo-300">{level}</h3>
              {tenses.filter((t) => t.level === level).map((t) => (
                <div key={t.tense} className="flex items-start gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
                  <div className="flex-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">{t.tense}</p>
                    <p className="text-lg"><TappableText text={t.sentence} origin={`Card: ${word.lemma}`} /></p>
                    <p className="text-sm text-slate-600 dark:text-slate-400">{t.rulePt}</p>
                    <TranslationToggle en={t.sentence} online />
                  </div>
                  <SpeakIcon text={t.sentence} />
                </div>
              ))}
            </div>
          ))}
        </section>
      )}

      {!verb && examples.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-black">Frases com a palavra</h2>
            <ListenAllButton texts={examples} />
          </div>
          {examples.map((s) => (
            <div key={s} className="flex flex-col gap-1 rounded-2xl bg-white p-4 text-lg ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
              <div className="flex items-start gap-3">
                <p className="flex-1"><TappableText text={s} origin={`Card: ${word.term}`} /></p>
                <SpeakIcon text={s} />
              </div>
              <TranslationToggle en={s} />
            </div>
          ))}
        </section>
      )}

      <button type="button" onClick={async () => { await deleteWord(word.id); navigate('/palavras') }}
        className="mt-4 min-h-12 rounded-2xl text-sm font-bold text-rose-800 ring-1 ring-rose-300 hover:bg-rose-50 dark:text-rose-300 dark:ring-rose-900 dark:hover:bg-rose-950">
        Remover de Minhas palavras
      </button>
    </main>
  )
}

/** Lets the learner change the complement used in the generated sentences ("at the hotel"). */
function ComplementField({ word, fallback }: { word: MyWordRecord; fallback: string }) {
  const [value, setValue] = useState(word.complement ?? fallback)
  return (
    <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); await db.myWords.update(word.id, { complement: value.trim() }) }}>
      <label className="flex flex-1 flex-col gap-1">
        <span className="text-sm text-slate-600 dark:text-slate-400">Complemento das frases (pode mudar)</span>
        <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="ex.: at the hotel"
          className="min-h-12 rounded-2xl bg-white px-4 ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:bg-slate-900 dark:ring-slate-700" />
      </label>
      <button type="submit" className="mt-6 min-h-12 rounded-2xl bg-slate-900 px-4 font-extrabold text-slate-50 dark:bg-slate-100 dark:text-slate-900">Usar</button>
    </form>
  )
}

/** Write the translation of a word saved "para traduzir depois", or correct one. */
function TranslationEditor({ word }: { word: MyWordRecord }) {
  const missing = !word.translationPt.trim()
  const [open, setOpen] = useState(missing)
  const [pt, setPt] = useState(word.translationPt)
  const [error, setError] = useState('')
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-1 min-h-10 text-sm font-bold text-indigo-300 underline">
        Corrigir a tradução
      </button>
    )
  }
  return (
    <form className="mt-3 flex flex-col gap-2"
      onSubmit={async (e) => {
        e.preventDefault()
        try {
          setError('')
          await setWordTranslation(word.id, pt)
          setOpen(false)
        } catch (err) {
          setError(err instanceof Error ? err.message : String(err))
        }
      }}>
      {missing && <p className="text-amber-200">Guardada sem tradução. Escreva o significado para ela virar card de revisão.</p>}
      <input value={pt} onChange={(e) => setPt(e.target.value)} aria-label="Tradução em português" placeholder="tradução em português"
        className="min-h-12 rounded-2xl bg-slate-50 px-4 text-slate-900 ring-1 ring-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-400" />
      <div className="grid grid-cols-2 gap-2">
        {!missing ? (
          <button type="button" onClick={() => { setPt(word.translationPt); setOpen(false) }} className="min-h-12 rounded-2xl font-extrabold ring-1 ring-slate-500">Cancelar</button>
        ) : <span />}
        <button type="submit" disabled={!pt.trim()} className="min-h-12 rounded-2xl bg-indigo-500 font-extrabold text-slate-950 disabled:opacity-40">Salvar tradução</button>
      </div>
      {error && <p role="alert" className="text-sm font-bold text-rose-300">Não consegui salvar neste aparelho: {error}</p>}
    </form>
  )
}
