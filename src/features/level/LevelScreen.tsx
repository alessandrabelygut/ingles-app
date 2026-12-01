import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getLevel } from '../../content'
import { LEVEL_UP_ACCURACY } from '../../core/progress/levelProgress'
import { tryLevelUp } from '../../db/level'
import type { LevelId } from '../../content/types'
import { useLevelSnapshot } from './useLevel'

function Row({ label, done, total, weight }: { label: string; done: number; total: number; weight: string }) {
  const pct = Math.min(100, Math.round((done / total) * 100))
  return (
    <li className="rounded-2xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <div className="flex justify-between font-semibold"><span>{label}</span><span>{Math.min(done, total)} / {total}</span></div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"><div className="h-full rounded-full bg-indigo-600" style={{ width: `${pct}%` }} /></div>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        {done >= total ? 'Completo ✓' : `Faltam ${total - done}`} · vale {weight} da barra
      </p>
    </li>
  )
}

export function LevelScreen() {
  const snap = useLevelSnapshot()
  const [celebrate, setCelebrate] = useState<LevelId | null>(null)

  if (celebrate) {
    return (
      <main className="flex flex-col items-center gap-6 pt-16 text-center">
        <div className="animate-pop text-7xl" aria-hidden>🏆</div>
        <h1 className="text-3xl font-black">Parabéns! Você chegou ao {celebrate}!</h1>
        <p className="text-lg">Todo esse esforço diário valeu a pena. O nível {celebrate} está liberado.</p>
        <Link to="/" className="flex min-h-14 w-full items-center justify-center rounded-2xl bg-emerald-700 text-lg font-extrabold text-white">Começar o {celebrate}</Link>
      </main>
    )
  }
  if (!snap) return <p className="pt-10 text-center">Carregando…</p>

  const level = getLevel(snap.level)
  const { progress, accuracy } = snap
  return (
    <main className="flex flex-col gap-5">
      <Link to="/" className="text-sm font-medium text-indigo-700 underline dark:text-indigo-300">← Início</Link>
      <h1 className="text-2xl font-black">{level.id} · {progress.percent}%</h1>
      <p>O que falta para {level.next ? `subir para o ${level.next}` : 'completar este nível'}:</p>
      <ul className="flex flex-col gap-3">
        <Row label="Lições concluídas" done={snap.lessonsDone} total={level.totalLessons} weight="40%" />
        <Row label="Cards dominados (21+ dias)" done={snap.masteredCards} total={level.masteredCardsTarget} weight="40%" />
        <Row label="Missões concluídas" done={snap.missionsDone} total={level.totalMissions} weight="20%" />
      </ul>
      <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
        <p className="font-semibold">Acerto nas últimas 100 revisões: {accuracy === null ? '—' : `${Math.round(accuracy * 100)}%`}</p>
        <p className="text-sm text-slate-600 dark:text-slate-400">Para subir de nível: barra em 100% e pelo menos {LEVEL_UP_ACCURACY * 100}% de acerto.</p>
      </div>
      <p className="text-sm text-slate-600 dark:text-slate-400">Cards dos seus documentos contam no hábito, não na barra.</p>
      {progress.needsConsolidation && <p className="rounded-2xl bg-amber-100 p-4 font-semibold text-amber-950 dark:bg-amber-900 dark:text-amber-50">Falta consolidar: acerte mais nas revisões.</p>}
      {progress.canLevelUp && (
        <button type="button" onClick={async () => setCelebrate(await tryLevelUp())}
          className="min-h-14 rounded-2xl bg-emerald-700 text-lg font-extrabold text-white">
          Subir para o {level.next}!
        </button>
      )}
    </main>
  )
}
