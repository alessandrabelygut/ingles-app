import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import dialoguesJson from '../../content/dialogues.json'
import type { Dialogue } from '../../content/types'
import { decodeSubtitle, guessEpisode } from '../../core/series/srt'
import { baseName, readZip } from '../../core/series/zip'
import { db, type EpisodeRecord } from '../../db/schema'
import { importEpisode } from '../../db/series'

const dialogues = dialoguesJson as Dialogue[]
const code = (e: { season: number; episode: number }) => `T${e.season} · E${String(e.episode).padStart(2, '0')}`

/** "Séries": the learner's own subtitles, episode by episode, plus short original dialogues. */
export function SeriesScreen() {
  const episodes = useLiveQuery(() => db.episodes.toArray(), [])
  const [message, setMessage] = useState<string | null>(null)
  const [pasting, setPasting] = useState(false)
  const bySeries = new Map<string, EpisodeRecord[]>()
  for (const e of [...(episodes ?? [])].sort((a, b) => a.season - b.season || a.episode - b.episode)) bySeries.set(e.series, [...(bySeries.get(e.series) ?? []), e])

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return
    setMessage('Importando…')
    // Plain .srt files and .srt files inside .zip archives (a whole season at once).
    const subtitles: { name: string; buffer: ArrayBuffer }[] = []
    const failed: string[] = []
    for (const file of Array.from(files)) {
      try {
        if (/\.zip$/i.test(file.name)) {
          const entries = await readZip(await file.arrayBuffer(), (n) => /\.srt$/i.test(n) && !baseName(n).startsWith('.'))
          if (!entries.length) failed.push(`${file.name} (sem .srt dentro)`)
          for (const e of entries) subtitles.push({ name: baseName(e.name), buffer: e.data.buffer as ArrayBuffer })
        } else {
          subtitles.push({ name: file.name, buffer: await file.arrayBuffer() })
        }
      } catch {
        failed.push(file.name)
      }
    }
    let done = 0
    for (const sub of subtitles) {
      try {
        await importEpisode(guessEpisode(sub.name), decodeSubtitle(sub.buffer))
        done++
      } catch {
        failed.push(sub.name)
      }
    }
    setMessage([done ? `${done} ${done === 1 ? 'episódio importado' : 'episódios importados'}.` : '', failed.length ? `Não consegui ler: ${failed.join(', ')}.` : ''].join(' ').trim())
  }

  return (
    <main className="flex flex-col gap-5">
      <Link to="/" className="text-sm font-bold text-indigo-700 underline dark:text-indigo-300">← Início</Link>
      <header>
        <h1 className="text-3xl font-black">Séries</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-400">Importe a legenda em inglês (.srt) do episódio que você vai assistir. Leia as falas, toque nas palavras para traduzir e pratique.</p>
      </header>

      <label className="flex min-h-14 cursor-pointer items-center justify-center rounded-2xl bg-indigo-700 text-lg font-extrabold text-white focus-within:outline-3 focus-within:outline-indigo-500 dark:bg-indigo-500 dark:text-slate-950">
        📂 Importar legendas (.srt ou .zip)
        <input type="file" accept=".srt,.zip,.txt,text/plain,application/zip" multiple className="sr-only" onChange={(e) => { void onFiles(e.target.files); e.target.value = '' }} />
      </label>
      <p className="-mt-3 text-center text-xs text-slate-600 dark:text-slate-400">Pode escolher vários arquivos ou um .zip com a temporada inteira. Nome tipo “Serie S01E02 Título.srt” já separa série, episódio e título.</p>
      {pasting ? <PasteForm onDone={(m) => { setPasting(false); setMessage(m) }} /> : (
        <button type="button" onClick={() => setPasting(true)} className="min-h-12 rounded-2xl bg-white font-extrabold ring-1 ring-slate-300 dark:bg-slate-900 dark:ring-slate-700">📋 Colar texto da legenda</button>
      )}
      {message && <p role="status" className="rounded-2xl bg-indigo-50 p-4 dark:bg-slate-900">{message}</p>}

      {[...bySeries.entries()].map(([series, eps]) => (
        <section key={series} className="flex flex-col gap-2">
          <h2 className="text-xl font-black">{series}</h2>
          {eps.map((e) => {
            const pct = Math.round((Math.min(e.position, e.lines.length) / e.lines.length) * 100)
            return (
              <Link key={e.id} to={`/episodio/${encodeURIComponent(e.id)}`} className="flex flex-col gap-2 rounded-2xl bg-white p-4 ring-1 ring-slate-200 hover:ring-indigo-400 dark:bg-slate-900 dark:ring-slate-800">
                <span className="flex items-center justify-between font-extrabold">
                  <span>{code(e)}{e.title ? ` · ${e.title}` : ''}</span>
                  <span className="text-sm text-slate-600 dark:text-slate-400">{pct}%</span>
                </span>
                <span className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" aria-hidden>
                  <span className="block h-full rounded-full bg-indigo-500" style={{ width: `${pct}%` }} />
                </span>
                <span className="text-sm text-slate-600 dark:text-slate-400">{e.lines.length} falas</span>
              </Link>
            )
          })}
        </section>
      ))}

      <section className="flex flex-col gap-2">
        <h2 className="text-xl font-black">Diálogos do app</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">Cenas curtas no estilo de série, de viagem e trabalho, escritas para o app.</p>
        {dialogues.map((d) => (
          <Link key={d.id} to={`/dialogo/${d.id}`} className="flex min-h-16 flex-col justify-center rounded-2xl bg-white px-4 py-3 ring-1 ring-slate-200 hover:ring-indigo-400 dark:bg-slate-900 dark:ring-slate-800">
            <span className="font-extrabold">🎬 {d.title}</span>
            <span className="text-sm text-slate-600 dark:text-slate-400">{d.setting}</span>
          </Link>
        ))}
      </section>
      <p className="text-center text-sm text-slate-600 dark:text-slate-400">🔒 As legendas ficam salvas só neste aparelho.</p>
    </main>
  )
}

function PasteForm({ onDone }: { onDone: (message: string) => void }) {
  const [series, setSeries] = useState('')
  const [season, setSeason] = useState(1)
  const [episode, setEpisode] = useState(1)
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const input = 'min-h-12 rounded-2xl bg-slate-50 px-4 ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:bg-slate-950 dark:ring-slate-700'
  return (
    <form className="flex flex-col gap-3 rounded-3xl bg-white p-5 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800"
      onSubmit={async (e) => {
        e.preventDefault()
        try {
          const ep = await importEpisode({ series: series.trim() || 'Minha série', season, episode }, text)
          onDone(`Importado: ${ep.series} ${code(ep)} (${ep.lines.length} falas).`)
        } catch (err) {
          setError((err as Error).message)
        }
      }}>
      <label className="flex flex-col gap-1"><span className="font-bold">Série</span><input value={series} onChange={(e) => setSeries(e.target.value)} className={input} placeholder="nome da série" /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1"><span className="font-bold">Temporada</span><input type="number" min={1} value={season} onChange={(e) => setSeason(Number(e.target.value) || 1)} className={input} /></label>
        <label className="flex flex-col gap-1"><span className="font-bold">Episódio</span><input type="number" min={1} value={episode} onChange={(e) => setEpisode(Number(e.target.value) || 1)} className={input} /></label>
      </div>
      <label className="flex flex-col gap-1">
        <span className="font-bold">Texto da legenda</span>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} className="rounded-2xl bg-slate-50 p-3 font-mono text-sm ring-1 ring-slate-300 dark:bg-slate-950 dark:ring-slate-700" placeholder={'1\n00:00:01,000 --> 00:00:03,000\nHello!'} />
      </label>
      {error && <p role="alert" className="font-bold text-rose-800 dark:text-rose-300">{error}</p>}
      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={() => onDone('')} className="min-h-14 rounded-2xl bg-white font-extrabold ring-1 ring-slate-300 dark:bg-slate-900 dark:ring-slate-700">Cancelar</button>
        <button type="submit" disabled={!text.trim()} className="min-h-14 rounded-2xl bg-indigo-700 font-extrabold text-white disabled:opacity-40 dark:bg-indigo-500 dark:text-slate-950">Importar</button>
      </div>
    </form>
  )
}
