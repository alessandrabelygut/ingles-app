// Adds the words of a "palavras-novas-*.json" file (exported from "Minhas palavras") to the app's
// dictionary, so they ship with the next version. Usage: npm run add-words -- path/to/palavras-novas.json
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { buildLexicon, type VerbEntry } from '../src/core/words/lexicon'
import { mergeIntoContent, parseNewWordsFile } from '../src/core/words/learnerWords'

const file = process.argv[2]
if (!file) {
  console.error('Usage: npm run add-words -- path/to/palavras-novas.json')
  process.exit(1)
}
const dictPath = fileURLToPath(new URL('../src/content/dictionary.json', import.meta.url))
const verbsPath = fileURLToPath(new URL('../src/content/verbs.json', import.meta.url))
const dictionary = JSON.parse(readFileSync(dictPath, 'utf8')) as Record<string, string>
const verbs = JSON.parse(readFileSync(verbsPath, 'utf8')) as VerbEntry[]
const words = parseNewWordsFile(JSON.parse(readFileSync(file, 'utf8')))

const out = mergeIntoContent(dictionary, verbs, words, buildLexicon(dictionary, verbs))
writeFileSync(dictPath, JSON.stringify(out.dictionary, null, 1) + '\n')
writeFileSync(verbsPath, '[\n' + out.verbs.map((v) => '  ' + JSON.stringify(v).replace(/","/g, '", "').replace(/":"/g, '": "')).join(',\n') + '\n]\n')
console.log(`Added ${out.added.length}: ${out.added.join(', ') || '-'}`)
if (out.skipped.length) console.log(`Skipped (already known, no translation or a passage): ${out.skipped.join(', ')}`)
console.log('Review the meanings (and irregular verb forms), then run npm test.')
