import { Link } from 'react-router-dom'
import { getLevel } from '../../content'
import { textBar } from '../../core/progress/levelProgress'
import { useLevelSnapshot } from './useLevel'

/** Always-visible level bar on the home screen. Tapping opens the details. */
export function LevelBar() {
  const snap = useLevelSnapshot()
  if (!snap) return <div className="h-24 animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-800" />
  const { level, progress } = snap
  const next = getLevel(level).next
  return (
    <Link to="/nivel" aria-label={`Nível ${level}, ${progress.percent}% ${next ? `rumo ao ${next}` : ''}. Toque para ver o que falta.`}
      className="block rounded-3xl bg-white p-4 ring-1 ring-slate-200 hover:ring-indigo-400 dark:bg-slate-900 dark:ring-slate-800">
      <div className="flex items-baseline justify-between font-semibold">
        <span className="text-2xl">{level}</span>
        <span className="text-lg">{progress.percent}%{next && <span className="text-slate-600 dark:text-slate-400"> → {next}</span>}</span>
      </div>
      <div className="mt-2 h-4 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" aria-hidden>
        <div className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-emerald-600 transition-all duration-700" style={{ width: `${progress.percent}%` }} />
      </div>
      <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400" aria-hidden>{level} {textBar(progress.percent)} {progress.percent}%{next ? ` → ${next}` : ''}</p>
      {progress.canLevelUp && <p className="mt-2 font-semibold text-emerald-700 dark:text-emerald-400">🎉 Você pode subir para o {next}! Toque aqui.</p>}
      {progress.needsConsolidation && <p className="mt-2 font-semibold text-amber-800 dark:text-amber-300">Falta consolidar: acerte mais nas revisões.</p>}
    </Link>
  )
}
