import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { levelFromPlacement, levels, placementTest } from '../../content'
import type { LevelId } from '../../content/types'
import { shuffle } from '../../core/exercises/check'
import { setLevel } from '../../db/level'
import { loadSettings, saveSettings } from '../../settings'

type Step = 'intro' | 'test' | 'result' | 'goal'

const primary = 'min-h-14 w-full rounded-2xl bg-indigo-700 text-lg font-extrabold text-white disabled:opacity-40 dark:bg-indigo-500 dark:text-slate-950'
const chip = (on: boolean) =>
  `min-h-12 rounded-2xl px-4 text-lg font-semibold ring-1 ${on ? 'bg-indigo-700 text-white ring-indigo-700 dark:bg-indigo-500 dark:text-slate-950' : 'bg-white ring-slate-300 dark:bg-slate-900 dark:ring-slate-700'}`

export function OnboardingScreen() {
  const navigate = useNavigate()
  const [step, setStep] = useState<Step>('intro')
  const [qIndex, setQIndex] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [level, setLevelChoice] = useState<LevelId>('B1')
  const [goal, setGoal] = useState(loadSettings().dailyGoalMinutes)
  const [newCards, setNewCards] = useState(loadSettings().newCardsPerDay)

  if (step === 'intro') {
    return (
      <main className="flex flex-col gap-6 pt-8">
        <h1 className="text-3xl font-black">Boas-vindas! 👋</h1>
        <p className="text-lg">Em 10 a 15 minutos por dia você vai treinar inglês para a viagem e para o trabalho.</p>
        <p className="text-lg">Primeiro, 8 perguntas rápidas para descobrir seu nível.</p>
        <p className="rounded-2xl bg-emerald-50 p-4 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-50">🔒 Tudo fica salvo só neste aparelho. Nada é enviado para a internet.</p>
        <button type="button" className={primary} onClick={() => setStep('test')}>Começar teste</button>
        <button type="button" className="min-h-12 font-semibold text-indigo-700 underline dark:text-indigo-300" onClick={() => setStep('result')}>
          Já sei meu nível, pular teste
        </button>
      </main>
    )
  }

  if (step === 'test') {
    const q = placementTest[qIndex]
    const options = shuffle(q.options, q.id)
    const answerQ = (opt: string) => {
      const total = correct + (opt === q.answer ? 1 : 0)
      setCorrect(total)
      if (qIndex + 1 < placementTest.length) setQIndex(qIndex + 1)
      else {
        setLevelChoice(levelFromPlacement(total))
        setStep('result')
      }
    }
    return (
      <main className="flex flex-col gap-6 pt-6">
        <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Pergunta {qIndex + 1} de {placementTest.length}</p>
        <h1 className="text-2xl font-semibold">{q.prompt}</h1>
        <div className="flex flex-col gap-3">
          {options.map((o) => (
            <button key={o} type="button" onClick={() => answerQ(o)}
              className="min-h-14 rounded-2xl bg-white px-4 py-3 text-left text-lg ring-1 ring-slate-300 hover:bg-slate-100 dark:bg-slate-900 dark:ring-slate-700 dark:hover:bg-slate-800">
              {o}
            </button>
          ))}
        </div>
        <button type="button" className="text-sm text-slate-600 underline dark:text-slate-400" onClick={() => answerQ('')}>Não sei</button>
      </main>
    )
  }

  if (step === 'result') {
    return (
      <main className="flex flex-col gap-6 pt-8">
        <h1 className="text-2xl font-black">Seu nível</h1>
        {qIndex > 0 && <p className="text-lg">Você acertou {correct} de {placementTest.length}. Sugestão: <strong>{level}</strong>.</p>}
        <p>Se achar que não combina, escolha outro. Você pode mudar depois.</p>
        <div role="radiogroup" aria-label="Nível" className="grid grid-cols-5 gap-2">
          {levels.map((l) => (
            <button key={l.id} type="button" role="radio" aria-checked={level === l.id} onClick={() => setLevelChoice(l.id)} className={chip(level === l.id)}>
              {l.id}
            </button>
          ))}
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400">{levels.find((l) => l.id === level)?.name}</p>
        <button type="button" className={primary} onClick={() => setStep('goal')}>Continuar</button>
      </main>
    )
  }

  return (
    <main className="flex flex-col gap-6 pt-8">
      <h1 className="text-2xl font-black">Sua meta diária</h1>
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 font-medium">Minutos por dia</legend>
        <div className="flex gap-2">
          {[5, 10, 15].map((m) => (
            <button key={m} type="button" aria-pressed={goal === m} onClick={() => setGoal(m)} className={chip(goal === m)}>{m} min</button>
          ))}
        </div>
      </fieldset>
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 font-medium">Cards novos por dia</legend>
        <div className="flex flex-wrap gap-2">
          {[5, 10, 15, 20].map((n) => (
            <button key={n} type="button" aria-pressed={newCards === n} onClick={() => setNewCards(n)} className={chip(newCards === n)}>{n}</button>
          ))}
        </div>
      </fieldset>
      <button type="button" className={primary}
        onClick={async () => {
          await setLevel(level)
          saveSettings({ ...loadSettings(), dailyGoalMinutes: goal, newCardsPerDay: newCards, onboarded: true })
          navigate('/', { replace: true })
        }}>
        Pronto, vamos lá!
      </button>
    </main>
  )
}
