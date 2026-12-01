import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { missions } from '../../content'
import { canCompleteMission, usedTargets } from '../../core/missions/rules'
import { speak } from '../../core/speech'
import { db } from '../../db/schema'
import { loadSettings } from '../../settings'
import { recordingSupported, useRecorder } from './useRecorder'

export function MissionScreen() {
  const { missionId } = useParams()
  const mission = missions.find((m) => m.id === missionId)
  const [mode, setMode] = useState<'audio' | 'text'>(recordingSupported() ? 'audio' : 'text')
  const [text, setText] = useState('')
  const [checks, setChecks] = useState<boolean[]>(() => mission?.selfCheck.map(() => false) ?? [])
  const [finished, setFinished] = useState(false)
  const rec = useRecorder()
  const audioUrl = useMemo(() => (rec.blob ? URL.createObjectURL(rec.blob) : null), [rec.blob])
  useEffect(() => () => { if (audioUrl) URL.revokeObjectURL(audioUrl) }, [audioUrl])

  if (!mission) return <p>Missão não encontrada. <Link to="/missoes" className="underline">Voltar</Link></p>

  const hasAudio = mode === 'audio' && !!rec.blob
  const answerText = mode === 'text' ? text : ''
  const ready = canCompleteMission(checks, hasAudio, answerText)
  const used = usedTargets(mission.vocabTargets, answerText)

  const save = async () => {
    await db.missionAttempts.add({
      id: `${mission.id}-${Date.now()}`,
      missionId: mission.id,
      level: mission.level,
      text: answerText || undefined,
      audio: hasAudio ? rec.blob! : undefined,
      checklist: checks,
      completedAt: Date.now(),
    })
    setFinished(true)
  }

  if (finished) {
    return (
      <main className="flex flex-col items-center gap-6 pt-12 text-center">
        <div className="animate-pop text-6xl" aria-hidden>🚀</div>
        <h1 className="text-3xl font-black">Missão cumprida!</h1>
        <p className="text-lg">Falar sem roteiro é o que mais aproxima você do B2. Sua resposta ficou salva só neste aparelho.</p>
        <Link to="/missoes" className="flex min-h-14 w-full items-center justify-center rounded-2xl bg-indigo-700 text-lg font-extrabold text-white dark:bg-indigo-500 dark:text-slate-950">Ver missões</Link>
      </main>
    )
  }

  const card = 'rounded-2xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800'
  return (
    <main className="flex flex-col gap-5">
      <Link to="/missoes" className="text-sm font-medium text-indigo-700 underline dark:text-indigo-300">← Missões</Link>
      <h1 className="text-2xl font-black">{mission.title}</h1>
      <section className={card}>
        <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Situação</h2>
        <p className="text-lg">{mission.contextPt}</p>
      </section>
      <section>
        <h2 className="mb-2 font-semibold">Use estas palavras</h2>
        <div className="flex flex-wrap gap-2">
          {mission.vocabTargets.map((v) => (
            <button key={v} type="button" onClick={() => speak(v.replace('...', ''), loadSettings().voice)}
              className={`min-h-10 rounded-full px-3 text-sm font-medium ring-1 ${used.includes(v) ? 'bg-emerald-100 text-emerald-950 ring-emerald-600 dark:bg-emerald-900 dark:text-emerald-50' : 'bg-white ring-slate-300 dark:bg-slate-900 dark:ring-slate-700'}`}>
              {used.includes(v) && '✓ '}{v}
            </button>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <div role="radiogroup" aria-label="Forma de resposta" className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-200 p-1 dark:bg-slate-800">
          {(['audio', 'text'] as const).map((m) => (
            <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} disabled={m === 'audio' && !recordingSupported()}
              className={`min-h-11 rounded-xl text-sm font-semibold disabled:opacity-40 ${mode === m ? 'bg-white shadow dark:bg-slate-950' : ''}`}>
              {m === 'audio' ? '🎙️ Gravar' : '✍️ Escrever'}
            </button>
          ))}
        </div>
        {mode === 'audio' ? (
          <div className="flex flex-col gap-3">
            <button type="button" onClick={rec.recording ? rec.stop : rec.start}
              className={`min-h-16 rounded-2xl text-lg font-semibold text-white ${rec.recording ? 'animate-pulse bg-rose-700' : 'bg-indigo-700 dark:bg-indigo-500 dark:text-slate-950'}`}>
              {rec.recording ? '⏹ Parar gravação' : rec.blob ? '🎙️ Gravar de novo' : '🎙️ Começar a gravar'}
            </button>
            {audioUrl && <audio controls src={audioUrl} className="w-full" />}
            {rec.error && <p className="text-rose-800 dark:text-rose-300">{rec.error}</p>}
          </div>
        ) : (
          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium">Sua resposta em inglês</span>
            <textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false}
              className="rounded-2xl bg-white p-4 text-lg ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:bg-slate-900 dark:ring-slate-700" />
          </label>
        )}
      </section>

      <fieldset className={card}>
        <legend className="px-1 font-semibold">Autoavaliação</legend>
        <p className="mb-2 text-sm text-slate-600 dark:text-slate-400">Marque tudo o que você conseguiu. A missão só conta com a lista completa.</p>
        <div className="flex flex-col gap-1">
          {mission.selfCheck.map((item, i) => (
            <label key={item} className="flex min-h-12 items-center gap-3">
              <input type="checkbox" className="size-6 shrink-0 accent-indigo-700" checked={checks[i]} onChange={(e) => setChecks(checks.map((c, j) => (j === i ? e.target.checked : c)))} />
              <span>{item}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <button type="button" disabled={!ready} onClick={save}
        className="min-h-14 rounded-2xl bg-emerald-700 text-lg font-extrabold text-white disabled:bg-slate-400 disabled:text-slate-100 dark:disabled:bg-slate-700">
        Concluir missão
      </button>
      {!ready && <p className="-mt-2 text-center text-sm text-slate-600 dark:text-slate-400">Para concluir: responda (gravando ou escrevendo) e marque toda a lista.</p>}
    </main>
  )
}
