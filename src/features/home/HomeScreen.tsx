import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { BigButton } from '../../components/BigButton'
import { studyStreak } from '../../core/progress/streak'
import { db } from '../../db/schema'
import { t } from '../../i18n/pt-BR'
import { useDailyQueue } from '../review/useDailyQueue'
import { LevelBar } from '../level/LevelBar'

const tiles = [
  { to: '/palavras', icon: '⭐', label: 'Minhas palavras' },
  { to: '/como-digo', icon: '💬', label: 'Como eu digo?' },
  { to: '/series', icon: '🎬', label: 'Séries' },
  { to: '/missoes', icon: '🧭', label: 'Missões' },
  { to: '/documentos', icon: '📄', label: 'Meus documentos' },
  { to: '/guia', icon: '📘', label: 'Guia' },
]

export function HomeScreen() {
  const queue = useDailyQueue()
  const streak = useLiveQuery(async () => {
    const logs = await db.dailyLog.toArray()
    return studyStreak(logs.filter((l) => l.lessonsDone > 0 || l.cardsReviewed > 0).map((l) => l.date))
  }, [])
  const due = queue?.length ?? 0
  return (
    <main className="flex flex-col gap-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-indigo-700 dark:text-indigo-300">{t.appName}</p>
          <h1 className="mt-1 text-3xl font-black">{t.home.greeting}</h1>
        </div>
        <Link to="/ajustes" aria-label="Ajustes" className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white text-xl ring-1 ring-slate-200 hover:ring-indigo-400 dark:bg-slate-900 dark:ring-slate-800">⚙️</Link>
      </header>
      <LevelBar streak={streak} />
      <BigButton to="/trilha">{t.home.continue} →</BigButton>
      <Link to="/revisao"
        className="flex min-h-16 items-center gap-4 rounded-3xl bg-white p-4 ring-1 ring-slate-200 hover:ring-indigo-400 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:bg-slate-900 dark:ring-slate-800">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-2xl dark:bg-indigo-950" aria-hidden>🗂️</span>
        <span className="flex-1">
          <span className="block text-lg font-extrabold">{t.home.review}</span>
          <span className="block text-sm text-slate-600 dark:text-slate-400">
            {queue === undefined ? '…' : due > 0 ? `${due} ${due === 1 ? 'cartão' : 'cartões'} para hoje` : 'Tudo em dia'}
          </span>
        </span>
        {due > 0 && <span className="rounded-full bg-indigo-700 px-3 py-1 text-sm font-extrabold text-white dark:bg-indigo-500 dark:text-slate-950">{due}</span>}
      </Link>
      <nav className="grid grid-cols-2 gap-3" aria-label="Mais">
        {tiles.map((tile) => (
          <Link key={tile.to} to={tile.to}
            className="flex min-h-24 flex-col justify-between rounded-3xl bg-white p-4 ring-1 ring-slate-200 hover:ring-indigo-400 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:bg-slate-900 dark:ring-slate-800">
            <span className="text-2xl" aria-hidden>{tile.icon}</span>
            <span className="font-extrabold">{tile.label}</span>
          </Link>
        ))}
      </nav>
      <p className="text-center text-sm text-slate-600 dark:text-slate-400">🔒 {t.home.privacy}</p>
    </main>
  )
}
