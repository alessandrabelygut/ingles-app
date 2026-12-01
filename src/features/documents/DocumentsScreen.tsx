import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { extractText } from '../../core/documents/extract'
import { deleteDocument, importDocument } from '../../db/documents'
import { db } from '../../db/schema'

export function DocumentsScreen() {
  const navigate = useNavigate()
  const docs = useLiveQuery(async () => {
    const [list, cards] = await Promise.all([db.documents.orderBy('importedAt').reverse().toArray(), db.cards.where('origin').equals('document').toArray()])
    return list.map((d) => ({ ...d, cards: cards.filter((c) => c.docId === d.id).length }))
  }, [])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setBusy(true)
    setError(null)
    try {
      const { type, text } = await extractText(file)
      if (!text.trim()) throw new Error('Não encontrei texto nesse arquivo. PDFs escaneados (imagem) não são suportados.')
      const id = await importDocument(file.name, type, text)
      navigate(`/documento/${id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não consegui ler o arquivo.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="flex flex-col gap-5">
      <Link to="/" className="text-sm font-medium text-indigo-700 underline dark:text-indigo-300">← Início</Link>
      <h1 className="text-2xl font-black">Meus documentos</h1>
      <p className="rounded-2xl bg-emerald-50 p-4 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-50">
        🔒 Os arquivos são lidos aqui mesmo, no seu aparelho. Nada sai do dispositivo.
      </p>
      <label className={`flex min-h-16 cursor-pointer items-center justify-center rounded-2xl bg-indigo-700 text-lg font-semibold text-white dark:bg-indigo-500 dark:text-slate-950 ${busy ? 'opacity-60' : ''}`}>
        {busy ? 'Lendo o arquivo…' : '📄 Importar PDF, DOCX, TXT ou MD'}
        <input type="file" className="sr-only" accept=".pdf,.docx,.txt,.md" disabled={busy} onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = '' }} />
      </label>
      {error && <p role="alert" className="rounded-2xl bg-rose-100 p-4 text-rose-950 dark:bg-rose-950 dark:text-rose-50">{error}</p>}
      <ul className="flex flex-col gap-3">
        {docs?.map((d) => (
          <li key={d.id} className="flex items-center gap-2 rounded-2xl bg-white p-3 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
            <Link to={`/documento/${d.id}`} className="flex min-h-12 flex-1 flex-col justify-center">
              <span className="font-semibold break-all">{d.name}</span>
              <span className="text-sm text-slate-600 dark:text-slate-400">{d.type.toUpperCase()} · {d.cards} {d.cards === 1 ? 'card' : 'cards'}</span>
            </Link>
            {confirmDelete === d.id ? (
              <span className="flex gap-1">
                <button type="button" onClick={() => deleteDocument(d.id)} className="min-h-11 rounded-xl bg-rose-700 px-3 text-sm font-semibold text-white">Apagar</button>
                <button type="button" onClick={() => setConfirmDelete(null)} className="min-h-11 rounded-xl px-3 text-sm">Cancelar</button>
              </span>
            ) : (
              <button type="button" aria-label={`Apagar ${d.name}`} onClick={() => setConfirmDelete(d.id)} className="size-11 rounded-xl text-lg hover:bg-slate-100 dark:hover:bg-slate-800">🗑️</button>
            )}
          </li>
        ))}
        {docs?.length === 0 && <li className="text-center text-slate-600 dark:text-slate-400">Nenhum documento ainda. Importe um texto do seu trabalho para criar cards com ele.</li>}
      </ul>
    </main>
  )
}
