import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLexicon } from '../words/useLexicon'
import stopwordsJson from '../../content/stopwords-en.json'
import { episodePractice } from '../../core/series/practice'
import { db, type EpisodeRecord } from '../../db/schema'
import { GapPractice } from '../../components/GapPractice'
import { ListenAllButton, SpeakIcon } from '../../components/Listen'
import { TappableText } from '../../components/TappableText'
import { LineTranslation } from './LineTranslation'

const PAGE = 20
const stopwords = new Set(stopwordsJson as string[])

function clock(s: number) {
  const m = Math.floor(s / 60)
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}

export function EpisodeScreen() {
  const { episodeId = '' } = useParams()
  const ep = useLiveQuery(() => db.episodes.get(episodeId), [episodeId])
  if (ep === undefined) return <p className="pt-10 text-center">Carregando…</p>
  if (!ep) return <p className="pt-10 text-center">Episódio não encontrado. <Link to="/series" className="underline">Voltar</Link></p>
  return <EpisodeView key={ep.id} ep={ep} />
}

function EpisodeView({ ep }: { ep: EpisodeRecord }) {
  const navigate = useNavigate()
  const [page, setPage] = useState(() => Math.floor(Math.min(ep.position, ep.lines.length - 1) / PAGE))
  const [practice, setPractice] = useState(false)
  const saved = useLiveQuery(async () => new Set((await db.myWords.toArray()).flatMap((w) => [w.lemma, w.term])), [])
  const lexicon = useLexicon()
  const pages = Math.ceil(ep.lines.length / PAGE)
  const lines = ep.lines.slice(page * PAGE, (page + 1) * PAGE)
  const origin = `${ep.series} T${ep.season}E${String(ep.episode).padStart(2, '0')}`
  const exercises = useMemo(
    () => (practice && saved ? episodePractice(ep.lines.slice(0, Math.max(PAGE, ep.position + 1)).map((l) => l.text), lexicon, saved, stopwords, 8) : []),
    [practice, saved, ep, lexicon],
  )

  const goTo = (p: number) => {
    setPage(p)
    const reached = Math.min(ep.lines.length, (p + 1) * PAGE)
    if (reached > ep.position) void db.episodes.update(ep.id, { position: reached })
    window.scrollTo({ top: 0 })
  }

  return (
    <main className="flex flex-col gap-4">
      <Link to="/series" className="text-sm font-bold text-indigo-700 underline dark:text-indigo-300">← Séries</Link>
      <header>
        <p className="text-xs font-bold uppercase tracking-widest text-indigo-700 dark:text-indigo-300">{ep.series}</p>
        <h1 className="text-3xl font-black">Temporada {ep.season} · Episódio {ep.episode}</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">Toque numa palavra para traduzir e salvar. Para um trecho (ex.: “carried out by”), toque na primeira palavra e depois onde ele termina.</p>
      </header>

      {practice ? (
        exercises.length ? <GapPractice exercises={exercises} onClose={() => setPractice(false)} /> : <p>Carregando…</p>
      ) : (
        <button type="button" onClick={() => setPractice(true)} className="min-h-14 rounded-2xl bg-indigo-700 text-lg font-extrabold text-white dark:bg-indigo-500 dark:text-slate-950">
          ✏️ Praticar com as falas que já li
        </button>
      )}

      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-bold text-slate-600 dark:text-slate-400">Parte {page + 1} de {pages}</span>
        <ListenAllButton texts={lines.map((l) => l.text)} label="Ouvir esta parte" />
      </div>
      <ol className="flex flex-col gap-2">
        {lines.map((l, i) => {
          const n = page * PAGE + i
          const own = ep.translations?.[n]
          return (
            <li key={n} className="flex items-start gap-3 rounded-2xl bg-white p-3 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
              <span className="mt-1 w-10 shrink-0 font-mono text-xs text-slate-500 dark:text-slate-400">{clock(l.start)}</span>
              <div className="flex flex-1 flex-col gap-1">
                <p className="text-lg leading-relaxed"><TappableText text={l.text} origin={origin} sentencePt={own} /></p>
                <LineTranslation episodeId={ep.id} line={n} text={l.text} saved={own} />
              </div>
              <SpeakIcon text={l.text} />
            </li>
          )
        })}
      </ol>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" disabled={page === 0} onClick={() => goTo(page - 1)} className="min-h-14 rounded-2xl bg-white font-extrabold ring-1 ring-slate-300 disabled:opacity-40 dark:bg-slate-900 dark:ring-slate-700">← Anterior</button>
        <button type="button" disabled={page >= pages - 1} onClick={() => goTo(page + 1)} className="min-h-14 rounded-2xl bg-indigo-700 font-extrabold text-white disabled:opacity-40 dark:bg-indigo-500 dark:text-slate-950">Próxima →</button>
      </div>
      <button type="button" onClick={async () => { await db.episodes.delete(ep.id); navigate('/series') }}
        className="mt-4 min-h-12 rounded-2xl text-sm font-bold text-rose-800 ring-1 ring-rose-300 hover:bg-rose-50 dark:text-rose-300 dark:ring-rose-900 dark:hover:bg-rose-950">
        Apagar este episódio do aparelho
      </button>
    </main>
  )
}
