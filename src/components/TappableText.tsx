import { useState } from 'react'
import { WordSheet } from '../features/words/WordSheet'

/**
 * Renders an English sentence where every word can be tapped to see its translation and save it.
 * From the sheet the learner can widen the selection to a passage ("carried out by").
 * `origin` says where the sentence came from (shown in "Minhas palavras").
 * `sentencePt` is the sentence's translation when the screen knows it (e.g. the learner's own).
 */
export function TappableText({ text, origin, sentencePt, className = '' }: { text: string; origin?: string; sentencePt?: string; className?: string }) {
  const [picked, setPicked] = useState<number | null>(null)
  const parts = text.split(/(\s+)/)
  let ti = -1
  return (
    <>
      <span className={className}>
        {parts.map((part, i) => {
          if (!part.trim()) return <span key={i}>{part}</span>
          ti++
          if (!/[a-z]/i.test(part)) return <span key={i}>{part}</span>
          const index = ti
          return (
            <button key={i} type="button" onClick={() => setPicked(index)}
              className="inline rounded-md text-left underline decoration-slate-300 decoration-dotted underline-offset-4 hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:decoration-slate-600 dark:hover:bg-indigo-950">
              {part}
            </button>
          )
        })}
      </span>
      {picked !== null && <WordSheet sentence={text} index={picked} origin={origin} sentencePt={sentencePt} onClose={() => setPicked(null)} />}
    </>
  )
}
