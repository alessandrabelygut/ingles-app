# Inglês na Prática — offline English learning PWA (B1 → B2)

Personal study app for a Brazilian learner (B1, aiming for B2), 10–15 min/day.
Focus: autonomy for a work trip to Germany in March, and work vocabulary
(temperature mapping / sterilization validation). UI in Portuguese, study content in English.

## Stack
React 19 + TypeScript + Tailwind v4 + Vite · Dexie (IndexedDB) for progress · localStorage for settings ·
pdf.js and mammoth for reading documents · Vitest for unit tests · Playwright for screen checks.

## Commands
- `npm run dev` — dev server
- `npm test` — unit tests (Vitest)
- `npm run build` — type check + production build
- `npx eslint .` — lint
- `npm run add-words -- palavras-novas.json` — add the learner's exported new words to `dictionary.json` / `verbs.json` (then review meanings and irregular forms)
- `npm run preview` — serve the build (port 4173)

## Folder structure
- `src/content/` — ALL study content as JSON (levels, units, missions, grammar guide, glossary, `dictionary.json` + `verbs.json` = offline EN→PT lexicon, `phrasebook.json` = "Como eu digo?" structures, `dialogues.json` = original series-style dialogues, `expressions.json` = bank of phrasal verbs / expressions / collocations, `translations.json` = hand-written PT translation of every course sentence, read through `translate.ts`). `dictionary.test.ts` checks every word of the course sentences, phrasebook, dialogues and expression examples is in the lexicon, and that every course sentence has a translation. New course sentences need an entry in `translations.json`. `types.ts` is the schema; `validate.ts` + `content.test.ts` check every file.
- `src/core/` — pure logic, no React: `srs/sm2.ts` + `srs/queue.ts`, `progress/levelProgress.ts`, `exercises/` (answer check, lesson session), `missions/rules.ts`, `documents/` (extraction, frequent terms), `words/` (lemma lookup, verb tenses, gap exercises, multi-word expressions, `learnerWords.ts` = the learner's own word bank merged over the built-in lexicon via `useLexicon()`), `phrasebook/` (PT search), `series/` (.srt parsing, episode practice), `guide/search.ts`, `backup/`. Every module here has unit tests.
- `src/db/` — Dexie schema and repositories.
- `src/features/<screen>/` — screens (home, path, lesson, review, missions, documents, guide, backup, settings).
- `src/components/` — shared UI. `src/i18n/pt-BR.ts` — interface strings.
- `docs/material-map.md` — map of the reference material (structure only).

## PWA
`vite-plugin-pwa` precaches every asset (including the pdf.js worker), so the built app works fully offline and is installable. Routing uses `HashRouter` and `base: './'` so it runs from any static host or folder.

## Project rules
- **No AI and no backend.** Everything runs on the device and works offline. No network calls besides loading the app itself.
- **Content lives in JSON**, separate from code. Adding a unit = adding a JSON file in `src/content/units/`; it must pass `npm test`.
- **Words always inside real sentences.** Every exercise has `explanationPt`, shown when the learner gets it wrong.
- **Lessons ≤ 5 minutes.** One task per screen, big buttons, WCAG AA contrast, dark mode.
- **Series:** learners import their own .srt subtitles; they stay in IndexedDB. Never commit real subtitles or quote them in tests (use invented samples).
- **Copyright:** the published course book is used for structure only (topic order, level). Never copy its sentences, dialogues or exercises. The learner's own worksheets may be used directly (`source: "own-worksheet"`).
- **Confidentiality:** work documents are confidential. Never commit them, and never put company names, equipment IDs, document numbers or people's names in content. Use general technical terms with original sentences.
- **Document privacy:** imported documents, recordings and progress stay on the device (IndexedDB). Tell the user so in the UI.
- Code and commits in English; UI text in Portuguese.
- `material/` and `*.pdf` are git-ignored.

## Level progress bar
```
progress = 0.4 × min(1, lessonsDone / level.totalLessons)
         + 0.4 × min(1, masteredCards / level.masteredCardsTarget)
         + 0.2 × min(1, missionsDone / level.totalMissions)
masteredCards = course cards of the level with SM-2 interval ≥ 21 days
level up      = progress == 100% AND accuracy of the last 100 reviews ≥ 80%
```
Document cards never count towards the bar (only habit and history).
If the bar is full but accuracy < 80%: show "Falta consolidar: acerte mais nas revisões".

## SM-2 grades
Errei = 0, Difícil = 1, Bom = 2, Fácil = 3 → SM-2 quality 0, 3, 4, 5. Minimum ease factor 1.3.

## Working steps (one commit each)
(a) structure & data · (b) SM-2 & exercise engine · (c) cards & review · (d) levels & progress bar ·
(e) missions · (f) document import · (g) grammar guide, backup & PWA.
At the end of each step: `npm test` and `npm run build` pass, and the main screens are checked at 360 px width.
