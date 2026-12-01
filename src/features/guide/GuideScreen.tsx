import { useState } from 'react'
import { Link } from 'react-router-dom'
import glossaryJson from '../../content/glossary.json'
import guideJson from '../../content/grammar-guide.json'
import type { GlossaryEntry, GrammarTopic } from '../../content/types'
import { search } from '../../core/guide/search'
import { ListenButton } from '../lesson/ExerciseView'

const guide = guideJson as GrammarTopic[]
const glossary = glossaryJson as GlossaryEntry[]
const categoryLabel = { travel: 'Viagem', work: 'Trabalho', grammar: 'Gramática', daily: 'Dia a dia' }

export function GuideScreen() {
  const [q, setQ] = useState('')
  const [tab, setTab] = useState<'grammar' | 'glossary'>('grammar')
  const topics = search(guide, q, (g) => [g.title, g.summaryPt, ...g.examples, ...g.tipsPt])
  const entries = search(glossary, q, (e) => [e.term, e.pt, e.example])

  return (
    <main className="flex flex-col gap-4">
      <Link to="/" className="text-sm font-medium text-indigo-700 underline dark:text-indigo-300">← Início</Link>
      <h1 className="text-2xl font-black">Guia de dúvidas</h1>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Buscar (português ou inglês)</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ex.: although, desvio, preposição"
          className="min-h-12 rounded-2xl bg-white px-4 text-lg ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:bg-slate-900 dark:ring-slate-700" />
      </label>
      <div role="tablist" className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-200 p-1 dark:bg-slate-800">
        {(['grammar', 'glossary'] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} type="button" onClick={() => setTab(t)}
            className={`min-h-11 rounded-xl text-sm font-semibold ${tab === t ? 'bg-white shadow dark:bg-slate-950' : ''}`}>
            {t === 'grammar' ? `Mini-gramática (${topics.length})` : `Glossário (${entries.length})`}
          </button>
        ))}
      </div>
      {tab === 'grammar' ? (
        <div className="flex flex-col gap-3">
          {topics.map((g) => (
            <details key={g.id} className="rounded-2xl bg-white p-4 ring-1 ring-slate-200 open:ring-indigo-400 dark:bg-slate-900 dark:ring-slate-800">
              <summary className="min-h-8 cursor-pointer font-semibold">{g.title} <span className="text-xs font-normal text-slate-500 dark:text-slate-400">{g.level}</span></summary>
              <p className="mt-2">{g.summaryPt}</p>
              <ul className="mt-2 flex flex-col gap-1">
                {g.examples.map((ex) => <li key={ex} className="rounded-lg bg-slate-100 px-3 py-2 dark:bg-slate-800">{ex}</li>)}
              </ul>
              {g.tipsPt.map((tip) => <p key={tip} className="mt-2 text-sm">💡 {tip}</p>)}
            </details>
          ))}
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {entries.map((e) => (
            <li key={e.term} className="rounded-2xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold">{e.term}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">{categoryLabel[e.category]}</span>
              </div>
              <p>{e.pt}</p>
              <p className="mt-1 text-slate-700 dark:text-slate-300">{e.example}</p>
              <div className="mt-2"><ListenButton text={e.example} /></div>
            </li>
          ))}
        </ul>
      )}
      {topics.length === 0 && entries.length === 0 && <p className="text-center text-slate-600 dark:text-slate-400">Nada encontrado para “{q}”.</p>}
    </main>
  )
}
