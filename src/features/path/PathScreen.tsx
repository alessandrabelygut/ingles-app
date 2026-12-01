import { Link } from 'react-router-dom'
import { unitsForLevel } from '../../content'
import { t } from '../../i18n/pt-BR'

const themeColor = {
  travel: 'bg-sky-100 text-sky-900 dark:bg-sky-900/50 dark:text-sky-100',
  daily: 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-100',
  work: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-100',
}

export function PathScreen() {
  const units = unitsForLevel('B1')
  return (
    <main className="flex flex-col gap-4">
      <Link to="/" className="text-sm font-medium text-indigo-700 underline dark:text-indigo-300">← Início</Link>
      <h1 className="text-2xl font-bold">{t.path.title}</h1>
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
                    <span>{l.title}</span>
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
