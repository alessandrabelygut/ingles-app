// Content schema. All study content lives in JSON under src/content/ and must match these types.

export type LevelId = 'A1' | 'A2' | 'B1' | 'B2' | 'C1'

export interface Level {
  id: LevelId
  name: string
  totalLessons: number
  masteredCardsTarget: number
  totalMissions: number
  next: LevelId | null
}

export type Theme = 'travel' | 'daily' | 'work'
export type Source = 'own-worksheet' | 'original'

/** A vocabulary item, always shown inside a real sentence. */
export interface CardSeed {
  id: string
  term: string
  sentence: string
  translationPt: string
  note?: string
}

interface ExerciseBase {
  id: string
  /** Prompt shown to the learner (Portuguese instructions are fine). */
  prompt: string
  /** Shown in Portuguese when the learner answers wrong. */
  explanationPt: string
}

export interface MultipleChoiceExercise extends ExerciseBase {
  type: 'multipleChoice'
  options: string[]
  answer: string
}

export interface FillBlankExercise extends ExerciseBase {
  type: 'fillBlank'
  /** Sentence with "___" marking the gap. */
  sentence: string
  answer: string
  accept?: string[]
}

export interface ListenChooseExercise extends ExerciseBase {
  type: 'listenChoose'
  /** Text spoken by Web Speech API. */
  audioText: string
  options: string[]
  answer: string
}

export interface BuildSentenceExercise extends ExerciseBase {
  type: 'buildSentence'
  blocks: string[]
  answer: string
  accept?: string[]
}

export type SentenceForm = 'affirmative' | 'negative' | 'question' | 'passive'

export interface TransformExercise extends ExerciseBase {
  type: 'transform'
  source: string
  target: SentenceForm
  answer: string
  accept?: string[]
}

export interface PrepositionSwapExercise extends ExerciseBase {
  type: 'prepositionSwap'
  sentence: string
  options: string[]
  answer: string
}

export type Exercise =
  | MultipleChoiceExercise
  | FillBlankExercise
  | ListenChooseExercise
  | BuildSentenceExercise
  | TransformExercise
  | PrepositionSwapExercise

export type ExerciseType = Exercise['type']

export interface Lesson {
  id: string
  title: string
  estMinutes: number
  vocab: CardSeed[]
  exercises: Exercise[]
}

export interface Unit {
  id: string
  level: LevelId
  order: number
  title: string
  theme: Theme
  source: Source
  /** Grammar topic, e.g. "Simple Past". Structure reference only. */
  grammar: string
  lessons: Lesson[]
}

export interface Mission {
  id: string
  level: LevelId
  unitId?: string
  title: string
  contextPt: string
  vocabTargets: string[]
  selfCheck: string[]
}

export interface PlacementQuestion {
  id: string
  level: LevelId
  prompt: string
  options: string[]
  answer: string
}

export interface GrammarTopic {
  id: string
  title: string
  level: LevelId
  summaryPt: string
  examples: string[]
  tipsPt: string[]
}

export interface GlossaryEntry {
  term: string
  pt: string
  example: string
  category: 'travel' | 'work' | 'grammar' | 'daily'
}

/** Short original dialogue in a natural, series-like style (written for the app). */
export interface Dialogue {
  id: string
  title: string
  setting: string
  theme: Theme
  source: 'original'
  lines: { speaker: string; text: string; pt: string }[]
}
