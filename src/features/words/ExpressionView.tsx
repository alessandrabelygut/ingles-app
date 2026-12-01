import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { expressions, kindLabelPt } from '../../content/expressions'
import { lexicon } from '../../content/lexicon'
import { sentencesWith } from '../../content/sentences'
import { translationOf } from '../../content/translate'
import { findExpressions, phrasalForms, tokenize, usageNotes } from '../../core/words/expressions'
import { gapExercises, tenseSentences, wordGapExercises } from '../../core/words/tenses'
import { db, type MyWordRecord } from '../../db/schema'
import { deleteWord } from '../../db/words'
import { GapPractice } from '../../components/GapPractice'
import { ListenAllButton, SpeakIcon } from '../../components/Listen'
import { TappableText } from '../../components/TappableText'
import { TranslationToggle } from '../../components/Translation'

const box = 'rounded-2xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800'
const h2 = 'text-sm font-bold uppercase tracking-widest text-slate-600 dark:text-slate-400'

/** Card of a saved passage: phrasal verb, expression or collocation (or the learner's own passage). */
export function ExpressionView({ word }: { word: MyWordRecord }) {
  const navigate = useNavigate()
  const [practice, setPractice] = useState(false)
  const entry = expressions.find((x) => x.id === word.expressionId)
  const verb = entry?.kind === 'phrasal' && entry.verb ? lexicon.verbs.get(entry.verb) : undefined
  const particle = entry?.particle ?? ''
  const complement = word.complement ?? entry?.c ?? verb?.c ?? ''

  const notes = useMemo(() => {
    if (!entry || !word.sentence) return []
    const tokens = tokenize(lexicon, word.sentence)
    const m = findExpressions(lexicon, [entry], tokens)[0]
    return m ? usageNotes(tokens, m) : []
  }, [entry, word.sentence])

  const tenses = useMemo(() => (verb ? tenseSentences(verb, complement, particle) : []), [verb, complement, particle])
  const examples = useMemo(() => {
    const own = entry?.examples.map((e) => e.en) ?? []
    return [...new Set([...own, ...sentencesWith(word.lemma, [], 4)])].filter((s) => s !== word.sentence)
  }, [entry, word.lemma, word.sentence])
  const exercises = useMemo(
    () => (verb ? gapExercises(verb, tenses, entry!.en) : wordGapExercises(word.lemma, [word.sentence ?? '', ...examples].filter(Boolean))),
    [verb, tenses, entry, word.lemma, word.sentence, examples],
  )
  const forms = verb ? phrasalForms(verb, particle) : null
  const ptOf = (en: string) => entry?.examples.find((e) => e.en === en)?.pt ?? translationOf(en)

  return (
    <main className="flex flex-col gap-5">
      <Link to="/palavras" className="text-sm font-bold text-indigo-700 underline dark:text-indigo-300">← Minhas palavras</Link>

      <section className="rounded-3xl bg-slate-900 p-5 text-slate-50 shadow-lg dark:bg-slate-800">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-widest text-indigo-300">
          <span>{entry ? kindLabelPt[entry.kind] : 'Trecho'}</span>
          {word.origin && <span className="truncate pl-3">de: {word.origin}</span>}
        </div>
        <div className="mt-1 flex items-center justify-between gap-3">
          <p className="text-4xl font-black break-words">{word.lemma}</p>
          <SpeakIcon text={word.lemma} />
        </div>
        <p className="text-lg text-slate-300">{word.translationPt}</p>
        <div className="ticket-tear my-4" style={{ '--tear-color': 'var(--color-slate-600)' } as React.CSSProperties} aria-hidden />
        <div className="flex flex-col gap-1.5">
          {word.term.toLowerCase() !== word.lemma && <p>Você salvou “{word.term}”, que usa <strong>{word.lemma}</strong>.</p>}
          {entry ? <p>{entry.explanationPt}</p> : <p>Trecho que você salvou com a sua tradução. Veja como ele aparece nas frases abaixo.</p>}
          {verb && <p>Verbo principal: <strong>{verb.v}</strong> ({verb.pt}). Num phrasal verb, quem muda de tempo é o verbo; a partícula “{particle}” fica igual.</p>}
          {notes.map((n) => <p key={n}>{n}</p>)}
        </div>
      </section>

      {word.sentence && (
        <section className="flex flex-col gap-2">
          <h2 className={h2}>Onde você viu</h2>
          <div className={`flex flex-col gap-1 text-lg ${box}`}>
            <div className="flex items-start gap-3">
              <p className="flex-1"><TappableText text={word.sentence} origin={word.origin} sentencePt={word.sentencePt} /></p>
              <SpeakIcon text={word.sentence} />
            </div>
            <TranslationToggle en={word.sentence} pt={word.sentencePt} online open />
          </div>
        </section>
      )}

      {forms && (
        <section className="flex flex-col gap-2">
          <h2 className={h2}>Formas</h2>
          <dl className="grid grid-cols-2 gap-2 text-center">
            {[['Base', forms.base], ['Passado', forms.past], ['Particípio', forms.pp], ['-ing', forms.ing], ['he / she / it', forms.third]].map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-white p-3 ring-1 ring-slate-200 last:col-span-2 dark:bg-slate-900 dark:ring-slate-800">
                <dt className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">{k}</dt>
                <dd className="text-lg font-extrabold">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-slate-600 dark:text-slate-400">Voz passiva: be + particípio, ex.: “was {forms.pp} by…” = “foi … por…”.</p>
        </section>
      )}

      {practice ? (
        <GapPractice exercises={exercises} onClose={() => setPractice(false)} />
      ) : exercises.length > 0 && (
        <button type="button" onClick={() => setPractice(true)} className="min-h-14 rounded-2xl bg-indigo-700 text-lg font-extrabold text-white dark:bg-indigo-500 dark:text-slate-950">
          ✏️ Praticar: preencher lacunas ({exercises.length})
        </button>
      )}

      {examples.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-black">Exemplos</h2>
            <ListenAllButton texts={examples} />
          </div>
          {examples.map((s) => (
            <div key={s} className={`flex flex-col gap-1 text-lg ${box}`}>
              <div className="flex items-start gap-3">
                <p className="flex-1"><TappableText text={s} origin={`Card: ${word.lemma}`} /></p>
                <SpeakIcon text={s} />
              </div>
              <TranslationToggle en={s} pt={ptOf(s)} />
            </div>
          ))}
        </section>
      )}

      {verb && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-black">Nos tempos verbais</h2>
            <ListenAllButton texts={tenses.map((t) => t.sentence)} />
          </div>
          <ComplementField id={word.id} initial={complement} />
          {(['B1', 'B2'] as const).map((level) => (
            <div key={level} className="flex flex-col gap-2">
              <h3 className="text-sm font-bold uppercase tracking-widest text-indigo-700 dark:text-indigo-300">{level}</h3>
              {tenses.filter((t) => t.level === level).map((t) => (
                <div key={t.tense} className={`flex items-start gap-3 ${box}`}>
                  <div className="flex-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">{t.tense}</p>
                    <p className="text-lg"><TappableText text={t.sentence} origin={`Card: ${word.lemma}`} /></p>
                    <p className="text-sm text-slate-600 dark:text-slate-400">{t.rulePt}</p>
                  </div>
                  <SpeakIcon text={t.sentence} />
                </div>
              ))}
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

function ComplementField({ id, initial }: { id: string; initial: string }) {
  const [value, setValue] = useState(initial)
  return (
    <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); await db.myWords.update(id, { complement: value.trim() }) }}>
      <label className="flex flex-1 flex-col gap-1">
        <span className="text-sm text-slate-600 dark:text-slate-400">Complemento das frases (pode mudar)</span>
        <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="ex.: the mapping"
          className="min-h-12 rounded-2xl bg-white px-4 ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:bg-slate-900 dark:ring-slate-700" />
      </label>
      <button type="submit" className="mt-6 min-h-12 rounded-2xl bg-slate-900 px-4 font-extrabold text-slate-50 dark:bg-slate-100 dark:text-slate-900">Usar</button>
    </form>
  )
}
