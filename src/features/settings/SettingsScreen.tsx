import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { levels } from '../../content'
import { exportBackup, importBackup } from '../../db/backup'
import { setLevel } from '../../db/level'
import { db } from '../../db/schema'
import { loadSettings, saveSettings, type Settings } from '../../settings'

const chip = (on: boolean) =>
  `min-h-11 rounded-xl px-3 font-semibold ring-1 ${on ? 'bg-indigo-700 text-white ring-indigo-700 dark:bg-indigo-500 dark:text-slate-950' : 'bg-white ring-slate-300 dark:bg-slate-900 dark:ring-slate-700'}`
const section = 'flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800'

function Choice<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { v: T; l: string }[]; onChange: (v: T) => void }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => <button key={String(o.v)} type="button" aria-pressed={value === o.v} onClick={() => onChange(o.v)} className={chip(value === o.v)}>{o.l}</button>)}
      </div>
    </fieldset>
  )
}

export function SettingsScreen() {
  const [s, setS] = useState<Settings>(loadSettings)
  const state = useLiveQuery(() => db.levelState.get('me'), [])
  const [msg, setMsg] = useState<string | null>(null)
  const [pendingImport, setPendingImport] = useState<unknown>(null)

  const update = (patch: Partial<Settings>) => {
    const next = { ...s, ...patch }
    setS(next)
    saveSettings(next)
    if (patch.darkMode) {
      const dark = next.darkMode === 'dark' || (next.darkMode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
      document.documentElement.classList.toggle('dark', dark)
    }
  }

  const download = async () => {
    const data = await exportBackup()
    const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `ingles-app-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setMsg('Backup salvo. Guarde o arquivo num lugar seguro.')
  }

  const readFile = async (file: File | undefined) => {
    if (!file) return
    try {
      setPendingImport(JSON.parse(await file.text()))
      setMsg(null)
    } catch {
      setMsg('Não consegui ler esse arquivo.')
    }
  }

  return (
    <main className="flex flex-col gap-5">
      <Link to="/" className="text-sm font-medium text-indigo-700 underline dark:text-indigo-300">← Início</Link>
      <h1 className="text-2xl font-black">Ajustes</h1>
      <section className={section}>
        <Choice label="Nível atual" value={state?.current ?? 'B1'} options={levels.map((l) => ({ v: l.id, l: l.id }))} onChange={(v) => setLevel(v)} />
        <Choice label="Meta diária" value={s.dailyGoalMinutes} options={[5, 10, 15].map((v) => ({ v, l: `${v} min` }))} onChange={(v) => update({ dailyGoalMinutes: v })} />
        <Choice label="Cards novos por dia" value={s.newCardsPerDay} options={[5, 10, 15, 20].map((v) => ({ v, l: String(v) }))} onChange={(v) => update({ newCardsPerDay: v })} />
        <Choice label="Tema" value={s.darkMode} options={[{ v: 'system', l: 'Automático' }, { v: 'light', l: 'Claro' }, { v: 'dark', l: 'Escuro' }]} onChange={(v) => update({ darkMode: v })} />
        <Choice label="Sotaque do áudio" value={s.voice} options={[{ v: 'en-US', l: 'Americano' }, { v: 'en-GB', l: 'Britânico' }]} onChange={(v) => update({ voice: v })} />
      </section>
      <section className={section}>
        <h2 className="font-semibold">Backup</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">Seu progresso, baralhos, documentos e gravações ficam só neste aparelho. Exporte um backup para não perder nada ou para passar para outro aparelho.</p>
        <button type="button" onClick={download} className="min-h-12 rounded-xl bg-indigo-700 font-semibold text-white dark:bg-indigo-500 dark:text-slate-950">⬇️ Exportar backup</button>
        <label className="flex min-h-12 cursor-pointer items-center justify-center rounded-xl font-semibold ring-1 ring-slate-300 dark:ring-slate-700">
          ⬆️ Importar backup
          <input type="file" accept=".json,application/json" className="sr-only" onChange={(e) => { void readFile(e.target.files?.[0]); e.target.value = '' }} />
        </label>
        {pendingImport !== null && (
          <div className="flex flex-col gap-2 rounded-xl bg-amber-100 p-3 text-amber-950 dark:bg-amber-900 dark:text-amber-50">
            <p className="font-semibold">Importar substitui todo o progresso atual deste aparelho. Continuar?</p>
            <div className="flex gap-2">
              <button type="button" className="min-h-11 flex-1 rounded-xl bg-amber-700 font-semibold text-white"
                onClick={async () => {
                  try { await importBackup(pendingImport); setMsg('Backup importado!'); setS(loadSettings()) } catch (e) { setMsg(e instanceof Error ? e.message : 'Falha ao importar.') }
                  setPendingImport(null)
                }}>Sim, importar</button>
              <button type="button" className="min-h-11 flex-1 rounded-xl ring-1 ring-amber-700" onClick={() => setPendingImport(null)}>Cancelar</button>
            </div>
          </div>
        )}
        {msg && <p role="status" className="font-semibold">{msg}</p>}
      </section>
    </main>
  )
}
