import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { lexicon } from '../../content/lexicon'
import { withLearnerWords } from '../../core/words/learnerWords'
import type { Lexicon } from '../../core/words/lexicon'
import { db } from '../../db/schema'

/** The app's lexicon plus the words the learner added to "Minhas palavras" (kept on this device). */
export function useLexicon(): Lexicon {
  const words = useLiveQuery(() => db.myWords.toArray(), [])
  return useMemo(() => (words ? withLearnerWords(lexicon, words) : lexicon), [words])
}
