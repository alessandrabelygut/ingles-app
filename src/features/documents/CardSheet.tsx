import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { addDocumentCard, createThemeDeck } from '../../db/documents'
import { db } from '../../db/schema'

export interface Draft {
  term: string
  sentence: string
  docId: string
}

const input = 'min-h-12 rounded-xl bg-white px-3 text-lg ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:bg-slate-900 dark:ring-slate-700'

export function CardSheet({ draft, onClose, onSaved }: { draft: Draft; onClose: () => void; onSaved: (term: string) => void }) {
  const decks = useLiveQuery(() => db.decks.toArray(), [])
  const [term, setTerm] = useState(draft.term)
  const [sentence, setSentence] = useState(draft.sentence)
  const [translation, setTranslation] = useState('')
  const [note, setNote] = useState('')
  const [deckId, setDeckId] = useState(`deck-${draft.docId}`)
  const [newDeck, setNewDeck] = useState('')

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    let target = deckId
    if (deckId === '__new' && newDeck.trim()) target = await createThemeDeck(newDeck.trim())
    await addDocumentCard({ term, sentence, translation, note, docId: draft.docId, deckId: target })
    onSaved(term)
  }

  return (
    <div className="fixed inset-0 z-10 flex items-end bg-slate-950/50" onClick={onClose}>
      <form role="dialog" aria-label="Criar card" onSubmit={save} onClick={(e) => e.stopPropagation()}
        className="mx-auto flex max-h-[90dvh] w-full max-w-md flex-col gap-3 overflow-y-auto rounded-t-3xl bg-slate-50 p-5 dark:bg-slate-950">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Novo card</h2>
          <button type="button" aria-label="Fechar" onClick={onClose} className="size-11 rounded-full text-2xl hover:bg-slate-200 dark:hover:bg-slate-800">×</button>
        </div>
        <label className="flex flex-col gap-1"><span className="text-sm font-medium">Termo (frente)</span>
          <input className={input} value={term} onChange={(e) => setTerm(e.target.value)} required /></label>
        <label className="flex flex-col gap-1"><span className="text-sm font-medium">Frase original do documento</span>
          <textarea className={`${input} py-2 text-base`} rows={3} value={sentence} onChange={(e) => setSentence(e.target.value)} /></label>
        <label className="flex flex-col gap-1"><span className="text-sm font-medium">Sua tradução (verso)</span>
          <input autoFocus className={input} value={translation} onChange={(e) => setTranslation(e.target.value)} required placeholder="Escreva em português" /></label>
        <label className="flex flex-col gap-1"><span className="text-sm font-medium">Nota (opcional)</span>
          <input className={input} value={note} onChange={(e) => setNote(e.target.value)} /></label>
        <label className="flex flex-col gap-1"><span className="text-sm font-medium">Baralho</span>
          <select className={input} value={deckId} onChange={(e) => setDeckId(e.target.value)}>
            {decks?.map((d) => <option key={d.id} value={d.id}>{d.docId ? `📄 ${d.name}` : `🏷️ ${d.name}`}</option>)}
            <option value="__new">+ Novo baralho por tema…</option>
          </select></label>
        {deckId === '__new' && (
          <label className="flex flex-col gap-1"><span className="text-sm font-medium">Nome do tema</span>
            <input className={input} value={newDeck} onChange={(e) => setNewDeck(e.target.value)} required placeholder="Ex.: Validação" /></label>
        )}
        <button type="submit" disabled={!term.trim() || !translation.trim()} className="mt-1 min-h-14 rounded-2xl bg-indigo-700 text-lg font-extrabold text-white disabled:opacity-40 dark:bg-indigo-500 dark:text-slate-950">
          Salvar card
        </button>
      </form>
    </div>
  )
}
