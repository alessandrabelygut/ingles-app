import { Link } from 'react-router-dom'
import { getLevel } from '../../content'
import { useLevelSnapshot } from './useLevel'

/** Always-visible level bar on the home screen, drawn as a boarding pass. Tapping opens the details. */
export function LevelBar({ streak }: { streak?: number }) {
  const snap = useLevelSnapshot()
  if (!snap) return <div className="h-48 animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-800" />
  const { level, progress } = snap
  const next = getLevel(level).next
  return (
    <Link to="/nivel" aria-label={`Nível ${level}, ${progress.percent}% ${next ? `rumo ao ${next}` : ''}. Toque para ver o que falta.`}
      className="block rounded-3xl bg-slate-900 p-5 text-slate-50 shadow-lg shadow-slate-900/15 ring-1 ring-slate-900 hover:ring-indigo-400 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:bg-slate-800 dark:ring-slate-700">
      <div className="flex items-center justify-between text-xs font-bold uppercase tracking-widest text-indigo-300">
        <span>Cartão de embarque</span>
        <span>Nível</span>
      </div>
      <div className="mt-2 flex items-center gap-3" aria-hidden>
        <span className="text-5xl font-black">{level}</span>
        <span className="flex flex-1 items-center gap-2 text-indigo-300">
          <span className="flex-1 border-t-2 border-dotted border-slate-500" />
          <span className="text-2xl">✈</span>
          <span className="flex-1 border-t-2 border-dotted border-slate-500" />
        </span>
        <span className="text-5xl font-black text-slate-400">{next ?? '★'}</span>
      </div>

      <div className="ticket-tear my-4" style={{ '--tear-color': 'var(--color-slate-600)' } as React.CSSProperties} aria-hidden />

      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Progresso</p>
          <p className="text-2xl font-extrabold">{progress.percent}%</p>
        </div>
        {streak !== undefined && (
          <div className="text-right">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Sequência</p>
            <p className="text-lg font-extrabold">🔥 {streak} {streak === 1 ? 'dia' : 'dias'}</p>
          </div>
        )}
      </div>
      <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-700" aria-hidden>
        <div className="h-full rounded-full bg-indigo-500 transition-all duration-700" style={{ width: `${progress.percent}%` }} />
      </div>
      {progress.canLevelUp && <p className="mt-3 font-bold text-emerald-300">🎉 Você pode subir para o {next}! Toque aqui.</p>}
      {progress.needsConsolidation && <p className="mt-3 font-bold text-indigo-300">Falta consolidar: acerte mais nas revisões.</p>}
    </Link>
  )
}
