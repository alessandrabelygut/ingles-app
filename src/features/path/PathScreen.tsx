import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { db } from '../../db/schema'
import { unitsForLevel } from '../../content'
import { t } from '../../i18n/pt-BR'

const themeColor = {
  travel: 'bg-sky-100 text-sky-900 dark:bg-sky-900/50 dark:text-sky-100',
  daily: 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-100',
  work: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-100',
}

export function PathScreen() {
  const state = useLiveQuery(() => db.levelState.get('me'), [])
  const done = useLiveQuery(async () => new Set((await db.lessonProgress.toArray()).map((p) => p.lessonId)), [])
  const current = state?.current ?? 'B1'
  const own = unitsForLevel(current)
  // Levels without content yet fall back to B1 so there is always something to study.
  const units = own.length > 0 ? own : unitsForLevel('B1')
  return (
    <main className="flex flex-col gap-4">
      <Link to="/" className="text-sm font-medium text-indigo-700 underline dark:text-indigo-300">← Início</Link>
      <h1 className="text-2xl font-black">{t.path.title} · {current}</h1>
      {own.length === 0 && (
        <p className="rounded-2xl bg-amber-100 p-4 text-amber-950 dark:bg-amber-900 dark:text-amber-50">
          As unidades do {current} ainda estão sendo criadas. Enquanto isso, siga a trilha B1.
        </p>
      )}
      <ol className="flex flex-col gap-3">
        {units.map((u) => (
          <li key={u.id} className="rounded-2xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
            <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${themeColor[u.theme]}`}>
              {t.themes[u.theme]}
            </span>
            <h2 className="mt-2 text-lg font-semibold">{u.order}. {u.title}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {u.grammar} · {t.path.lessons(u.lessons.length)}
            </p>
            <ul className="mt-3 flex flex-col gap-2">
              {u.lessons.map((l) => (
                <li key={l.id}>
                  <Link to={`/licao/${l.id}`} className="flex min-h-12 items-center justify-between rounded-xl bg-slate-100 px-3 font-medium hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700">
                    <span>{done?.has(l.id) && <span className="mr-1 text-emerald-700 dark:text-emerald-400" aria-label="concluída">✓</span>}{l.title}</span>
                    <span className="text-sm text-slate-600 dark:text-slate-400">{t.path.minutes(l.estMinutes)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </main>
  )
}
