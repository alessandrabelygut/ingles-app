import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import stopwords from '../../content/stopwords-en.json'
import { firstSentenceWith, frequentTerms, sentenceAround, splitParagraphs } from '../../core/documents/terms'
import { db } from '../../db/schema'
import { CardSheet, type Draft } from './CardSheet'

const PAGE = 40

export function ReaderScreen() {
  const { docId } = useParams()
  const doc = useLiveQuery(() => db.documents.get(docId ?? ''), [docId])
  const [tab, setTab] = useState<'read' | 'terms'>('read')
  const [shown, setShown] = useState(PAGE)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [selection, setSelection] = useState<{ text: string; paragraph: string; start: number } | null>(null)
  const [savedMsg, setSavedMsg] = useState<string | null>(null)

  const paragraphs = useMemo(() => (doc ? splitParagraphs(doc.text) : []), [doc])
  const terms = useMemo(() => (doc ? frequentTerms(doc.text, stopwords, 60) : []), [doc])

  useEffect(() => {
    const onSel = () => {
      const sel = window.getSelection()
      const text = sel?.toString().trim() ?? ''
      const node = sel?.anchorNode?.parentElement?.closest('[data-p]') as HTMLElement | null
      if (!text || !node || text.length > 300) return setSelection(null)
      const paragraph = paragraphs[Number(node.dataset.p)] ?? ''
      setSelection({ text, paragraph, start: Math.max(0, paragraph.indexOf(text)) })
    }
    document.addEventListener('selectionchange', onSel)
    return () => document.removeEventListener('selectionchange', onSel)
  }, [paragraphs])

  if (doc === undefined) return <p className="pt-10 text-center">Carregando…</p>
  if (doc === null || !doc) return <p>Documento não encontrado. <Link to="/documentos" className="underline">Voltar</Link></p>

  const openWord = (p: number, word: string, offset: number) => {
    if (window.getSelection()?.toString().trim()) return // the user is selecting a phrase
    const paragraph = paragraphs[p]
    setDraft({ term: word, sentence: sentenceAround(paragraph, offset, offset + word.length), docId: doc.id })
  }

  return (
    <main className="flex flex-col gap-4">
      <Link to="/documentos" className="text-sm font-medium text-indigo-700 underline dark:text-indigo-300">← Documentos</Link>
      <h1 className="text-xl font-bold break-all">{doc.name}</h1>
      <div role="tablist" className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-200 p-1 dark:bg-slate-800">
        {(['read', 'terms'] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} type="button" onClick={() => setTab(t)}
            className={`min-h-11 rounded-xl text-sm font-semibold ${tab === t ? 'bg-white shadow dark:bg-slate-950' : ''}`}>
            {t === 'read' ? 'Ler' : 'Termos frequentes'}
          </button>
        ))}
      </div>
      {savedMsg && <p role="status" className="animate-pop rounded-2xl bg-emerald-100 p-3 font-semibold text-emerald-950 dark:bg-emerald-900 dark:text-emerald-50">{savedMsg}</p>}

      {tab === 'read' ? (
        <>
          <p className="text-sm text-slate-600 dark:text-slate-400">Toque numa palavra ou selecione um trecho para criar um card.</p>
          <article className="flex flex-col gap-4 text-lg leading-relaxed">
            {paragraphs.slice(0, shown).map((para, p) => (
              <p key={p} data-p={p}>
                {tokenize(para).map((tok, i) =>
                  tok.word ? (
                    <span key={i} onClick={() => openWord(p, tok.text, tok.offset)} className="cursor-pointer rounded hover:bg-indigo-100 dark:hover:bg-indigo-900">{tok.text}</span>
                  ) : (
                    <span key={i}>{tok.text}</span>
                  ),
                )}
              </p>
            ))}
          </article>
          {shown < paragraphs.length && (
            <button type="button" onClick={() => setShown(shown + PAGE)} className="min-h-12 rounded-2xl ring-1 ring-slate-300 dark:ring-slate-700">Mostrar mais</button>
          )}
        </>
      ) : (
        <ul className="flex flex-col gap-2">
          {terms.map((t) => (
            <li key={t.term}>
              <button type="button" onClick={() => setDraft({ term: t.term, sentence: firstSentenceWith(doc.text, t.term), docId: doc.id })}
                className="flex min-h-12 w-full items-center justify-between rounded-xl bg-white px-4 ring-1 ring-slate-200 hover:ring-indigo-400 dark:bg-slate-900 dark:ring-slate-800">
                <span className="font-medium">{t.term}</span>
                <span className="text-sm text-slate-600 dark:text-slate-400">{t.count}×</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {selection && !draft && (
        <button type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => { setDraft({ term: selection.text, sentence: sentenceAround(selection.paragraph, selection.start, selection.start + selection.text.length), docId: doc.id }); window.getSelection()?.removeAllRanges() }}
          className="fixed inset-x-4 bottom-4 mx-auto min-h-14 max-w-md rounded-2xl bg-indigo-700 text-lg font-extrabold text-white shadow-xl dark:bg-indigo-500 dark:text-slate-950">
          Criar card com “{selection.text.length > 24 ? selection.text.slice(0, 24) + '…' : selection.text}”
        </button>
      )}

      {draft && (
        <CardSheet draft={draft} onClose={() => setDraft(null)}
          onSaved={(term) => { setDraft(null); setSavedMsg(`Card “${term}” criado! Ele vai aparecer na revisão do dia.`); setTimeout(() => setSavedMsg(null), 4000) }} />
      )}
    </main>
  )
}

function tokenize(text: string): { text: string; word: boolean; offset: number }[] {
  const out: { text: string; word: boolean; offset: number }[] = []
  const re = /[A-Za-z][A-Za-z'’-]*[A-Za-z]|[A-Za-z]/g
  let last = 0
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index), word: false, offset: last })
    out.push({ text: m[0], word: true, offset: m.index })
    last = m.index + m[0].length
  }
  if (last < text.length) out.push({ text: text.slice(last), word: false, offset: last })
  return out
}
