import { formLabelPt, verbForms, type Lookup, type VerbEntry } from './lexicon'

/** Short introduction in Portuguese: what this form is, what the base word means, and how the verb changes. */
export function explainWord(l: Lookup): string[] {
  const out: string[] = []
  if (l.form === 'contraction') return [`“${l.surface}” é a forma curta de “${l.lemma}”.`]
  if (l.verb) {
    if (l.surface !== l.lemma) out.push(`“${l.surface}” é o verbo “${l.lemma}” na ${formLabelPt[l.form]}.`)
    out.push(`“${l.lemma}” = ${l.pt}.`)
    out.push(verbNote(l.verb))
    return out
  }
  if (l.form === 'plural') out.push(`“${l.surface}” é o plural de “${l.lemma}”.`)
  else if (l.surface !== l.lemma) out.push(`“${l.surface}” vem de “${l.lemma}”.`)
  out.push(`“${l.lemma}” = ${l.pt}.`)
  return out
}

export function verbNote(v: VerbEntry): string {
  const f = verbForms(v)
  return f.irregular
    ? `É um verbo irregular: ${f.base} → ${f.past} (passado) → ${f.pp} (particípio). Vale decorar.`
    : `É um verbo regular: passado e particípio terminam em -ed (${f.past}).`
}
