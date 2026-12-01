import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { missions } from '../../content'
import { db } from '../../db/schema'

export function MissionsScreen() {
  const state = useLiveQuery(() => db.levelState.get('me'), [])
  const done = useLiveQuery(async () => new Set((await db.missionAttempts.toArray()).filter((a) => a.completedAt).map((a) => a.missionId)), [])
  const level = state?.current ?? 'B1'
  const own = missions.filter((m) => m.level === level)
  const list = own.length > 0 ? own : missions.filter((m) => m.level === 'B1')
  return (
    <main className="flex flex-col gap-4">
      <Link to="/" className="text-sm font-medium text-indigo-700 underline dark:text-indigo-300">← Início</Link>
      <h1 className="text-2xl font-black">Missões sem professor</h1>
      <p className="text-slate-700 dark:text-slate-300">Situações reais em português. Você responde em inglês, falando ou escrevendo, e depois se avalia.</p>
      <ul className="flex flex-col gap-3">
        {list.map((m) => (
          <li key={m.id}>
            <Link to={`/missao/${m.id}`} className="flex min-h-16 items-center justify-between gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200 hover:ring-indigo-400 dark:bg-slate-900 dark:ring-slate-800">
              <span className="font-semibold">{m.title}</span>
              {done?.has(m.id) ? <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">✓ Feita</span> : <span aria-hidden>›</span>}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
