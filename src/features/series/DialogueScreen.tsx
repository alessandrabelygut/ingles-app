import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import dialoguesJson from '../../content/dialogues.json'
import { useLexicon } from '../words/useLexicon'
import stopwordsJson from '../../content/stopwords-en.json'
import type { Dialogue } from '../../content/types'
import { episodePractice } from '../../core/series/practice'
import { db } from '../../db/schema'
import { GapPractice } from '../../components/GapPractice'
import { ListenAllButton, SpeakIcon } from '../../components/Listen'
import { TappableText } from '../../components/TappableText'

const dialogues = dialoguesJson as Dialogue[]
const stopwords = new Set(stopwordsJson as string[])

export function DialogueScreen() {
  const { dialogueId } = useParams()
  const d = dialogues.find((x) => x.id === dialogueId)
  const [showPt, setShowPt] = useState(false)
  const [practice, setPractice] = useState(false)
  const saved = useLiveQuery(async () => new Set((await db.myWords.toArray()).flatMap((w) => [w.lemma, w.term])), [])
  const lexicon = useLexicon()
  const exercises = useMemo(() => (d && saved ? episodePractice(d.lines.map((l) => l.text), lexicon, saved, stopwords, 6) : []), [d, saved, lexicon])
  if (!d) return <p className="pt-10 text-center">Diálogo não encontrado. <Link to="/series" className="underline">Voltar</Link></p>
  const speakers = [...new Set(d.lines.map((l) => l.speaker))]

  return (
    <main className="flex flex-col gap-4">
      <Link to="/series" className="text-sm font-bold text-indigo-700 underline dark:text-indigo-300">← Séries</Link>
      <header>
        <p className="text-xs font-bold uppercase tracking-widest text-indigo-700 dark:text-indigo-300">Diálogo do app</p>
        <h1 className="text-3xl font-black">{d.title}</h1>
        <p className="text-slate-600 dark:text-slate-400">{d.setting}</p>
      </header>
      <div className="flex flex-wrap gap-2">
        <ListenAllButton texts={d.lines.map((l) => l.text)} label="Ouvir o diálogo" />
        <button type="button" aria-pressed={showPt} onClick={() => setShowPt(!showPt)} className="min-h-12 rounded-2xl bg-white px-4 font-extrabold ring-1 ring-slate-300 dark:bg-slate-900 dark:ring-slate-700">
          {showPt ? 'Esconder tradução' : 'Mostrar tradução'}
        </button>
      </div>
      <ol className="flex flex-col gap-3">
        {d.lines.map((l, i) => {
          const right = speakers.indexOf(l.speaker) % 2 === 1
          return (
            <li key={i} className={`flex max-w-[92%] flex-col gap-1 rounded-3xl p-4 ring-1 ${right ? 'self-end rounded-br-md bg-slate-900 text-slate-50 ring-slate-900 dark:bg-slate-800 dark:ring-slate-700' : 'self-start rounded-bl-md bg-white ring-slate-200 dark:bg-slate-900 dark:ring-slate-800'}`}>
              <span className={`text-xs font-bold uppercase tracking-wider ${right ? 'text-indigo-300' : 'text-indigo-700 dark:text-indigo-300'}`}>{l.speaker}</span>
              <div className="flex items-start gap-2">
                <p className="flex-1 text-lg"><TappableText text={l.text} origin={`Diálogo: ${d.title}`} sentencePt={l.pt} /></p>
                <SpeakIcon text={l.text} />
              </div>
              {showPt && <p className={`text-sm ${right ? 'text-slate-300' : 'text-slate-600 dark:text-slate-400'}`}>{l.pt}</p>}
            </li>
          )
        })}
      </ol>
      {practice ? <GapPractice exercises={exercises} onClose={() => setPractice(false)} /> : (
        <button type="button" onClick={() => setPractice(true)} disabled={!exercises.length} className="min-h-14 rounded-2xl bg-indigo-700 text-lg font-extrabold text-white disabled:opacity-40 dark:bg-indigo-500 dark:text-slate-950">
          ✏️ Praticar com este diálogo
        </button>
      )}
    </main>
  )
}
