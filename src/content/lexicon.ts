import words from './dictionary.json'
import verbs from './verbs.json'
import { buildLexicon, type VerbEntry } from '../core/words/lexicon'

/** The app's offline EN→PT lexicon (dictionary + verb table). */
export const lexicon = buildLexicon(words as Record<string, string>, verbs as VerbEntry[])
