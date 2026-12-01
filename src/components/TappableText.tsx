import { useState } from 'react'
import { WordSheet } from '../features/words/WordSheet'

/**
 * Renders an English sentence where every word can be tapped to see its translation and save it.
 * `origin` says where the sentence came from (shown in "Minhas palavras").
 */
export function TappableText({ text, origin, className = '' }: { text: string; origin?: string; className?: string }) {
  const [picked, setPicked] = useState<{ word: string; previous?: string } | null>(null)
  const parts = text.split(/(\s+)/)
  const words = parts.filter((p) => p.trim())
  let wi = -1
  return (
    <>
      <span className={className}>
        {parts.map((part, i) => {
          if (!part.trim() || !/[a-z]/i.test(part)) return <span key={i}>{part}</span>
          wi++
          const previous = words[wi - 1]
          return (
            <button key={i} type="button" onClick={() => setPicked({ word: part, previous })}
              className="inline rounded-md text-left underline decoration-slate-300 decoration-dotted underline-offset-4 hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:decoration-slate-600 dark:hover:bg-indigo-950">
              {part}
            </button>
          )
        })}
      </span>
      {picked && <WordSheet word={picked.word} previous={picked.previous} sentence={text} origin={origin} onClose={() => setPicked(null)} />}
    </>
  )
}
