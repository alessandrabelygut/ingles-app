import { BigButton } from '../../components/BigButton'
import { t } from '../../i18n/pt-BR'
import { useDailyQueue } from '../review/useDailyQueue'
import { LevelBar } from '../level/LevelBar'

export function HomeScreen() {
  const queue = useDailyQueue()
  return (
    <main className="flex flex-col gap-6">
      <header>
        <p className="text-sm font-medium text-indigo-700 dark:text-indigo-300">{t.appName}</p>
        <h1 className="mt-1 text-3xl font-bold">{t.home.greeting}</h1>
      </header>
      <LevelBar />
      <div className="flex flex-col gap-3">
        <BigButton to="/trilha">{t.home.continue}</BigButton>
        <BigButton to="/revisao" variant="secondary">
          {t.home.review}{queue && queue.length > 0 ? ` (${queue.length})` : ''}
        </BigButton>
        <BigButton to="/missoes" variant="secondary">Missões</BigButton>
        <BigButton to="/documentos" variant="secondary">Meus documentos</BigButton>
      </div>
      <nav className="grid grid-cols-2 gap-3">
        <BigButton to="/guia" variant="secondary">📘 Guia</BigButton>
        <BigButton to="/ajustes" variant="secondary">⚙️ Ajustes</BigButton>
      </nav>
      <p className="text-center text-sm text-slate-600 dark:text-slate-400">{t.home.privacy}</p>
    </main>
  )
}
