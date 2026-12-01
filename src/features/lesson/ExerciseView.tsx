import { useMemo, useState } from 'react'
import type { Exercise } from '../../content/types'
import { checkAnswer, shuffle } from '../../core/exercises/check'
import { speak, speechAvailable } from '../../core/speech'
import { loadSettings } from '../../settings'
import { TappableText } from '../../components/TappableText'

const formLabel = { affirmative: 'afirmativa', negative: 'negativa', question: 'pergunta', passive: 'voz passiva' }

interface Props {
  exercise: Exercise
  /** Called once the learner commits an answer. */
  onAnswer: (correct: boolean, given: string) => void
  locked: boolean
}

export function ExerciseView({ exercise: e, onAnswer, locked }: Props) {
  switch (e.type) {
    case 'multipleChoice':
    case 'prepositionSwap':
    case 'listenChoose':
      return <ChoiceExercise key={e.id} exercise={e} onAnswer={onAnswer} locked={locked} />
    case 'fillBlank':
    case 'transform':
      return <TypingExercise key={e.id} exercise={e} onAnswer={onAnswer} locked={locked} />
    case 'buildSentence':
      return <BuildExercise key={e.id} exercise={e} onAnswer={onAnswer} locked={locked} />
  }
}

function Prompt({ children }: { children: React.ReactNode }) {
  return <h2 className="text-xl font-semibold leading-snug">{children}</h2>
}

export function ListenButton({ text, label = 'Ouvir' }: { text: string; label?: string }) {
  if (!speechAvailable()) return null
  return (
    <button
      type="button"
      onClick={() => speak(text, loadSettings().voice)}
      className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-indigo-100 px-4 font-semibold text-indigo-900 hover:bg-indigo-200 dark:bg-indigo-900/60 dark:text-indigo-100"
    >
      <span aria-hidden>🔊</span> {label}
    </button>
  )
}

function ChoiceExercise({ exercise: e, onAnswer, locked }: Props & { exercise: Extract<Exercise, { options: string[] }> }) {
  const [picked, setPicked] = useState<string | null>(null)
  const options = useMemo(() => shuffle(e.options, e.id), [e])
  const sentence = 'sentence' in e ? e.sentence : null
  return (
    <div className="flex flex-col gap-5">
      <Prompt>{e.prompt}</Prompt>
      {e.type === 'listenChoose' && (
        <div>
          <ListenButton text={e.audioText} label="Ouvir de novo" />
          {!speechAvailable() && <p className="text-sm">Áudio indisponível neste aparelho. Texto: “{e.audioText}”</p>}
        </div>
      )}
      {sentence && <p className="rounded-2xl bg-white p-4 text-lg shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800"><TappableText text={sentence} origin="Lição" /></p>}
      <div className="flex flex-col gap-3">
        {options.map((opt) => {
          const isPicked = picked === opt
          const isAnswer = opt === e.answer
          const state = !locked ? '' : isAnswer ? 'ring-2 ring-emerald-600 bg-emerald-50 dark:bg-emerald-950' : isPicked ? 'ring-2 ring-rose-600 bg-rose-50 dark:bg-rose-950' : 'opacity-60'
          return (
            <button
              key={opt}
              type="button"
              disabled={locked}
              onClick={() => {
                setPicked(opt)
                onAnswer(opt === e.answer, opt)
              }}
              className={`min-h-14 rounded-2xl bg-white px-4 py-3 text-left text-lg ring-1 ring-slate-300 hover:bg-slate-100 dark:bg-slate-900 dark:ring-slate-700 dark:hover:bg-slate-800 ${state}`}
            >
              {opt}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function TypingExercise({ exercise: e, onAnswer, locked }: Props & { exercise: Extract<Exercise, { type: 'fillBlank' | 'transform' }> }) {
  const [value, setValue] = useState('')
  const shown = e.type === 'fillBlank' ? e.sentence : e.source
  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(ev) => {
        ev.preventDefault()
        if (!locked && value.trim()) onAnswer(checkAnswer(e, value), value)
      }}
    >
      <Prompt>{e.prompt}</Prompt>
      <p className="rounded-2xl bg-white p-4 text-lg shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
        {e.type === 'transform' && <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Para {formLabel[e.target]}</span>}
        {e.type === 'transform' ? <TappableText text={shown} origin="Lição" /> : shown}
      </p>
      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium">Sua resposta</span>
        <input
          autoFocus
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          disabled={locked}
          value={value}
          onChange={(ev) => setValue(ev.target.value)}
          className="min-h-14 rounded-2xl bg-white px-4 text-lg ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:bg-slate-900 dark:ring-slate-700"
        />
      </label>
      {!locked && (
        <button type="submit" disabled={!value.trim()} className="min-h-14 rounded-2xl bg-indigo-700 text-lg font-extrabold text-white disabled:opacity-40 dark:bg-indigo-500 dark:text-slate-950">
          Verificar
        </button>
      )}
    </form>
  )
}

function BuildExercise({ exercise: e, onAnswer, locked }: Props & { exercise: Extract<Exercise, { type: 'buildSentence' }> }) {
  const pool = useMemo(() => shuffle(e.blocks.map((b, i) => ({ b, i })), e.id), [e])
  const [chosen, setChosen] = useState<number[]>([])
  const sentence = chosen.map((i) => e.blocks[i]).join(' ')
  return (
    <div className="flex flex-col gap-5">
      <Prompt>{e.prompt}</Prompt>
      <div className="flex min-h-20 flex-wrap content-start gap-2 rounded-2xl border-2 border-dashed border-slate-300 p-3 dark:border-slate-700" aria-label="Sua frase">
        {chosen.map((i) => (
          <button key={i} type="button" disabled={locked} onClick={() => setChosen(chosen.filter((c) => c !== i))}
            className="min-h-11 rounded-xl bg-indigo-700 px-3 text-white dark:bg-indigo-500 dark:text-slate-950">
            {e.blocks[i]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {pool.filter(({ i }) => !chosen.includes(i)).map(({ b, i }) => (
          <button key={i} type="button" disabled={locked} onClick={() => setChosen([...chosen, i])}
            className="min-h-11 rounded-xl bg-white px-3 ring-1 ring-slate-300 hover:bg-slate-100 dark:bg-slate-900 dark:ring-slate-700">
            {b}
          </button>
        ))}
      </div>
      {!locked && (
        <button type="button" disabled={chosen.length !== e.blocks.length} onClick={() => onAnswer(checkAnswer(e, sentence), sentence)}
          className="min-h-14 rounded-2xl bg-indigo-700 text-lg font-extrabold text-white disabled:opacity-40 dark:bg-indigo-500 dark:text-slate-950">
          Verificar
        </button>
      )}
    </div>
  )
}
