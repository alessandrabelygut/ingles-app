import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { checkAnswer } from '../../core/exercises/check'
import { isNew } from '../../core/srs/queue'
import type { Grade } from '../../core/srs/sm2'
import { gradeCard } from '../../db/repo'
import { db, type CardRecord } from '../../db/schema'
import { loadSettings, saveSettings, type Settings } from '../../settings'
import { ListenButton } from '../lesson/ExerciseView'
import { useDailyQueue } from './useDailyQueue'
import { TappableText } from '../../components/TappableText'
import { TranslationToggle } from '../../components/Translation'

type Mode = Settings['defaultCardMode']
const modes: { id: Mode; label: string }[] = [
  { id: 'en-pt', label: 'EN → PT' },
  { id: 'pt-en', label: 'PT → EN' },
  { id: 'typing', label: 'Digitando' },
]
const grades: { grade: Grade; label: string; cls: string }[] = [
  { grade: 0, label: 'Errei', cls: 'bg-rose-700 text-white' },
  { grade: 1, label: 'Difícil', cls: 'bg-amber-600 text-slate-950' },
  { grade: 2, label: 'Bom', cls: 'bg-emerald-700 text-white' },
  { grade: 3, label: 'Fácil', cls: 'bg-sky-700 text-white' },
]

function blankTerm(sentence: string, term: string): string {
  const re = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
  return re.test(sentence) ? sentence.replace(re, '_____') : sentence
}

export function ReviewScreen() {
  const loaded = useDailyQueue()
  const [queue, setQueue] = useState<CardRecord[] | null>(null)
  const [done, setDone] = useState(0)
  const [mode, setMode] = useState<Mode>(() => loadSettings().defaultCardMode)

  if (loaded && queue === null) setQueue(loaded)
  if (!queue) return <p className="pt-10 text-center">Carregando…</p>

  const card = queue[0]

  if (!card) {
    return (
      <main className="flex flex-col items-center gap-6 pt-10 text-center">
        <div className="animate-pop text-6xl" aria-hidden>✅</div>
        <h1 className="text-2xl font-black">{done > 0 ? 'Revisão do dia concluída!' : 'Nada para revisar agora'}</h1>
        <p className="text-slate-600 dark:text-slate-400">
          {done > 0 ? `Você revisou ${done} ${done === 1 ? 'card' : 'cards'}. Volte amanhã!` : 'Faça uma lição para ganhar cards novos.'}
        </p>
        <Link to="/" className="flex min-h-14 w-full items-center justify-center rounded-2xl bg-indigo-700 text-lg font-extrabold text-white dark:bg-indigo-500 dark:text-slate-950">Início</Link>
      </main>
    )
  }

  const onGrade = async (grade: Grade) => {
    const updated = await gradeCard(card, grade)
    setDone(done + 1)
    // A failed card comes back at the end of this session.
    setQueue(grade === 0 ? [...queue.slice(1), updated] : queue.slice(1))
  }

  return (
    <main className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <Link to="/" className="text-sm font-medium text-indigo-700 underline dark:text-indigo-300">← Início</Link>
        <span className="text-sm text-slate-600 dark:text-slate-400">Faltam {queue.length}</span>
      </div>
      <div role="radiogroup" aria-label="Modo dos cards" className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-200 p-1 dark:bg-slate-800">
        {modes.map((m) => (
          <button key={m.id} role="radio" aria-checked={mode === m.id} type="button"
            onClick={() => { setMode(m.id); saveSettings({ ...loadSettings(), defaultCardMode: m.id }) }}
            className={`min-h-11 rounded-xl text-sm font-semibold ${mode === m.id ? 'bg-white shadow dark:bg-slate-950' : 'text-slate-700 dark:text-slate-300'}`}>
            {m.label}
          </button>
        ))}
      </div>
      <CardView key={`${card.id}-${card.due}-${mode}`} card={card} mode={mode} onGrade={onGrade} />
    </main>
  )
}

function CardView({ card, mode, onGrade }: { card: CardRecord; mode: Mode; onGrade: (g: Grade) => void }) {
  const [revealed, setRevealed] = useState(false)
  const [typed, setTyped] = useState('')
  const docName = useLiveQuery(async () => (card.docId ? (await db.documents.get(card.docId))?.name : undefined), [card.docId])
  const ownPt = useLiveQuery(async () => (card.origin === 'word' ? (await db.myWords.get(card.id))?.sentencePt : undefined), [card.id, card.origin])
  const typedOk = mode === 'typing' && revealed
    ? checkAnswer({ id: card.id, type: 'fillBlank', prompt: '', explanationPt: '', sentence: '___', answer: card.front }, typed)
    : null

  return (
    <section className="flex flex-col gap-5">
      <div className="flex min-h-48 flex-col justify-center gap-3 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
        {isNew(card) && <span className="self-start rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-semibold text-violet-900 dark:bg-violet-900/60 dark:text-violet-100">Novo</span>}
        {card.origin === 'document' && <span className="self-start text-xs text-slate-500 dark:text-slate-400">Dos seus documentos</span>}
        {card.origin === 'word' && <Link to={`/palavra/${encodeURIComponent(card.id)}`} className="self-start text-xs font-bold text-indigo-700 underline dark:text-indigo-300">⭐ Minhas palavras · abrir card</Link>}
        {mode === 'en-pt' ? (
          <>
            <p className="text-3xl font-black">{card.front}</p>
            <div className="ticket-tear my-2" aria-hidden />
            <p className="text-lg text-slate-700 dark:text-slate-300"><TappableText text={card.sentence} origin="Revisão" /></p>
            <div><ListenButton text={card.sentence} /></div>
          </>
        ) : (
          <>
            <p className="text-3xl font-black">{card.back}</p>
            <div className="ticket-tear my-2" aria-hidden />
            <p className="text-lg text-slate-700 dark:text-slate-300">{blankTerm(card.sentence, card.front)}</p>
          </>
        )}
      </div>

      {mode === 'typing' && !revealed && (
        <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); setRevealed(true) }}>
          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium">Escreva em inglês</span>
            <input autoFocus autoCapitalize="off" autoCorrect="off" spellCheck={false} value={typed} onChange={(e) => setTyped(e.target.value)}
              className="min-h-14 rounded-2xl bg-white px-4 text-lg ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:bg-slate-900 dark:ring-slate-700" />
          </label>
          <button type="submit" className="min-h-14 rounded-2xl bg-indigo-700 text-lg font-extrabold text-white dark:bg-indigo-500 dark:text-slate-950">Verificar</button>
        </form>
      )}

      {mode !== 'typing' && !revealed && (
        <>
          <p className="text-center text-sm text-slate-600 dark:text-slate-400">Tente lembrar antes de ver a resposta.</p>
          <button type="button" onClick={() => setRevealed(true)} className="min-h-14 rounded-2xl bg-indigo-700 text-lg font-extrabold text-white dark:bg-indigo-500 dark:text-slate-950">Mostrar resposta</button>
        </>
      )}

      {revealed && (
        <div className="flex flex-col gap-4">
          <div className={`rounded-2xl p-4 ${typedOk === false ? 'bg-rose-100 dark:bg-rose-950' : typedOk ? 'animate-pop bg-emerald-100 dark:bg-emerald-950' : 'bg-slate-100 dark:bg-slate-800'}`}>
            {typedOk === true && <p className="font-bold">Acertou!</p>}
            {typedOk === false && <p className="font-bold">Quase! Você escreveu “{typed || '…'}”.</p>}
            <p className="text-xl font-semibold">{mode === 'en-pt' ? card.back : card.front}</p>
            {mode !== 'en-pt' && <p><TappableText text={card.sentence} origin="Revisão" /></p>}
            {/* Document sentences are confidential: never offer to send them to an online translator. */}
            <TranslationToggle en={card.sentence} pt={ownPt} online={card.origin !== 'document'} />
            {card.note && <p className="mt-1 text-sm">{card.note}</p>}
            {docName && <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">📄 {docName}</p>}
            {mode !== 'en-pt' && <div className="mt-2"><ListenButton text={card.sentence} /></div>}
          </div>
          <p className="text-center text-sm text-slate-600 dark:text-slate-400">Como foi?</p>
          <div className="grid grid-cols-2 gap-3">
            {grades.map((g) => (
              <button key={g.grade} type="button" onClick={() => onGrade(g.grade)}
                className={`min-h-14 rounded-2xl text-lg font-extrabold ${g.cls} ${typedOk === false && g.grade === 0 ? 'ring-4 ring-rose-300' : ''}`}>
                {g.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
