import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import phrasebookJson from '../../content/phrasebook.json'
import { lexicon } from '../../content/lexicon'
import { GOOD_MATCH, glossPt, googleTranslateUrl, reverseIndex, searchPhrases, type PhraseEntry } from '../../core/phrasebook/search'
import { db, type PhraseToLearnRecord } from '../../db/schema'
import { addPhraseToLearn, phrasesExportText, saveWord } from '../../db/words'
import { SpeakIcon } from '../../components/Listen'
import { TappableText } from '../../components/TappableText'

const phrasebook = phrasebookJson as PhraseEntry[]
const tags: Record<string, string> = { viagem: 'Viagem', hotel: 'Hotel', restaurante: 'Restaurante', trabalho: 'Trabalho', conversa: 'Conversa', tempo: 'Tempos verbais', saude: 'Saúde' }
const tagOf = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '')

let ptIndex: Map<string, string[]> | null = null
function index() {
  if (!ptIndex) ptIndex = reverseIndex([...Object.entries(lexicon.words), ...[...lexicon.verbs.values()].map((v) => [v.v, v.pt] as [string, string])])
  return ptIndex
}

/** "Como eu digo?": type a sentence in Portuguese, get the English structure explained. Offline. */
export function PhrasebookScreen() {
  const [query, setQuery] = useState('')
  const [submitted, setSubmitted] = useState('')
  const [tag, setTag] = useState<string | null>(null)
  const matches = useMemo(() => (submitted ? searchPhrases(phrasebook, submitted) : []), [submitted])
  const best = matches[0] && matches[0].score >= GOOD_MATCH ? matches[0] : null

  return (
    <main className="flex flex-col gap-5">
      <Link to="/" className="text-sm font-bold text-indigo-700 underline dark:text-indigo-300">← Início</Link>
      <header>
        <h1 className="text-3xl font-black">Como eu digo?</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-400">Escreva em português o que você quer dizer. O app procura a estrutura em inglês e explica.</p>
      </header>
      <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); setSubmitted(query.trim()) }}>
        <textarea value={query} onChange={(e) => setQuery(e.target.value)} rows={2} placeholder="ex.: acabamos de chegar" aria-label="Frase em português"
          className="rounded-2xl bg-white p-4 text-lg ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:bg-slate-900 dark:ring-slate-700" />
        <button type="submit" disabled={!query.trim()} className="min-h-14 rounded-2xl bg-indigo-700 text-lg font-extrabold text-white disabled:opacity-40 dark:bg-indigo-500 dark:text-slate-950">Procurar</button>
      </form>

      {submitted && best && <PhraseCard entry={best.entry} highlight />}
      {submitted && !best && <NotFound text={submitted} />}
      {submitted && matches.filter((m) => m !== best && m.score >= 0.25).length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-bold uppercase tracking-widest text-slate-600 dark:text-slate-400">{best ? 'Parecidas' : 'As mais parecidas que eu tenho'}</h2>
          {matches.filter((m) => m !== best && m.score >= 0.25).slice(0, 3).map((m) => <PhraseCard key={m.entry.id} entry={m.entry} />)}
        </section>
      )}

      <PhrasesToLearn />

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-black">Explorar estruturas</h2>
        <div className="flex flex-wrap gap-2">
          {Object.entries(tags).map(([k, label]) => (
            <button key={k} type="button" aria-pressed={tag === k} onClick={() => setTag(tag === k ? null : k)}
              className={`min-h-11 rounded-full px-4 font-bold ring-1 ${tag === k ? 'bg-slate-900 text-slate-50 ring-slate-900 dark:bg-slate-100 dark:text-slate-900' : 'bg-white ring-slate-300 dark:bg-slate-900 dark:ring-slate-700'}`}>
              {label}
            </button>
          ))}
        </div>
        {tag && phrasebook.filter((p) => tagOf(p.tag) === tag).map((p) => <PhraseCard key={p.id} entry={p} />)}
      </section>
      <p className="text-center text-sm text-slate-600 dark:text-slate-400">🔒 A busca funciona offline, no aparelho.</p>
    </main>
  )
}

function PhraseCard({ entry, highlight = false }: { entry: PhraseEntry; highlight?: boolean }) {
  return (
    <article className={`flex flex-col gap-2 rounded-3xl p-5 ring-1 ${highlight ? 'bg-slate-900 text-slate-50 ring-slate-900 dark:bg-slate-800 dark:ring-slate-700' : 'bg-white ring-slate-200 dark:bg-slate-900 dark:ring-slate-800'}`}>
      <p className={`text-sm ${highlight ? 'text-slate-300' : 'text-slate-600 dark:text-slate-400'}`}>“{entry.pt[0]}”</p>
      <div className="flex items-start gap-3">
        <p className="flex-1 text-2xl font-black"><TappableText text={entry.en} origin="Como eu digo?" /></p>
        <SpeakIcon text={entry.en} />
      </div>
      <p className={`self-start rounded-full px-3 py-1 text-sm font-bold ${highlight ? 'bg-indigo-500 text-slate-950' : 'bg-indigo-100 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-100'}`}>{entry.structure}</p>
      <p>{entry.explanationPt}</p>
    </article>
  )
}

function NotFound({ text }: { text: string }) {
  const gloss = useMemo(() => glossPt(index(), text), [text])
  const [kept, setKept] = useState(false)
  return (
    <section className="flex flex-col gap-3 rounded-3xl bg-white p-5 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <p className="text-lg font-black">Ainda não tenho essa frase no banco offline.</p>
      <p className="text-slate-600 dark:text-slate-400">Veja palavra por palavra (ajuda, mas a ordem em inglês pode mudar):</p>
      <ul className="flex flex-wrap gap-2">
        {gloss.map((g, i) => (
          <li key={i} className="rounded-2xl bg-slate-100 px-3 py-2 dark:bg-slate-800">
            <span className="block text-xs text-slate-600 dark:text-slate-400">{g.pt}</span>
            <span className="font-bold">{g.en.length ? g.en.join(' / ') : '—'}</span>
          </li>
        ))}
      </ul>
      <a href={googleTranslateUrl(text)} target="_blank" rel="noopener noreferrer"
        className="flex min-h-14 items-center justify-center rounded-2xl bg-white text-center font-extrabold ring-1 ring-slate-300 hover:bg-slate-100 dark:bg-slate-950 dark:ring-slate-700">
        Abrir no Google Tradutor ↗
      </a>
      <p className="-mt-1 text-center text-xs text-slate-600 dark:text-slate-400">Precisa de internet e abre fora do app.</p>
      <button type="button" disabled={kept} onClick={async () => { await addPhraseToLearn(text); setKept(true) }}
        className="min-h-14 rounded-2xl bg-indigo-700 px-3 font-extrabold text-white disabled:opacity-60 dark:bg-indigo-500 dark:text-slate-950">
        {kept ? '✓ Guardada em Frases para aprender' : 'Guardar em Frases para aprender'}
      </button>
    </section>
  )
}

function PhrasesToLearn() {
  const rows = useLiveQuery(() => db.phrasesToLearn.orderBy('createdAt').toArray(), [])
  const [copied, setCopied] = useState(false)
  if (!rows || rows.length === 0) return null
  const text = phrasesExportText(rows)
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-black">Frases para aprender ({rows.length})</h2>
      <p className="text-sm text-slate-600 dark:text-slate-400">Quando descobrir como se diz, escreva em inglês e salve em Minhas palavras. Você também pode exportar a lista para ela entrar no banco do app numa próxima versão.</p>
      {rows.map((r) => <PhraseToLearnRow key={r.id} row={r} />)}
      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(text); setCopied(true) } catch { setCopied(false) } }}
          className="min-h-12 rounded-2xl bg-white font-extrabold ring-1 ring-slate-300 dark:bg-slate-900 dark:ring-slate-700">{copied ? '✓ Copiada' : 'Copiar lista'}</button>
        <a href={`data:text/plain;charset=utf-8,${encodeURIComponent(text)}`} download="frases-para-aprender.txt"
          className="flex min-h-12 items-center justify-center rounded-2xl bg-white font-extrabold ring-1 ring-slate-300 dark:bg-slate-900 dark:ring-slate-700">Baixar .txt</a>
      </div>
    </section>
  )
}

function PhraseToLearnRow({ row }: { row: PhraseToLearnRecord }) {
  const [en, setEn] = useState(row.en ?? '')
  const [saved, setSaved] = useState(false)
  return (
    <form className="flex flex-col gap-2 rounded-2xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800"
      onSubmit={async (e) => {
        e.preventDefault()
        const value = en.trim()
        if (!value) return
        await db.phrasesToLearn.update(row.id, { en: value })
        await saveWord({ term: value, lemma: value.toLowerCase(), translationPt: row.pt, sentence: value, isVerb: false, source: 'phrase', origin: 'Como eu digo?' })
        setSaved(true)
      }}>
      <div className="flex items-start justify-between gap-2">
        <p className="font-bold">“{row.pt}”</p>
        <button type="button" aria-label="Apagar frase" onClick={() => db.phrasesToLearn.delete(row.id)} className="size-9 shrink-0 rounded-full text-xl hover:bg-slate-100 dark:hover:bg-slate-800">×</button>
      </div>
      <input value={en} onChange={(e) => setEn(e.target.value)} placeholder="Como se diz em inglês" aria-label={`Inglês para: ${row.pt}`} autoCapitalize="off"
        className="min-h-12 rounded-2xl bg-slate-50 px-4 ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:bg-slate-950 dark:ring-slate-700" />
      <button type="submit" disabled={!en.trim()} className="min-h-12 rounded-2xl bg-slate-900 font-extrabold text-slate-50 disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900">
        {saved ? '✓ Salva em Minhas palavras' : 'Salvar em Minhas palavras'}
      </button>
    </form>
  )
}
