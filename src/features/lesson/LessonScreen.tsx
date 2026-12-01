import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { units } from '../../content'
import * as S from '../../core/exercises/session'
import { completeLesson } from '../../db/repo'
import { fullSentence } from '../../core/exercises/fullSentence'
import { TranslationToggle } from '../../components/Translation'
import { SpeakIcon } from '../../components/Listen'
import { ExerciseView } from './ExerciseView'

const cheers = ['Mandou bem!', 'Isso aí!', 'Perfeito!', 'Boa!', 'Excelente!']
const encouragements = ['Quase! Errar faz parte de aprender.', 'Sem problema, olha a dica:', 'Faz parte! Veja a explicação:']

function pick<T>(list: T[], i: number): T {
  return list[i % list.length]
}

/** Remounts per lesson so navigating straight from one lesson to another starts a fresh session. */
export function LessonScreen() {
  const { lessonId } = useParams()
  return <LessonRunner key={lessonId} lessonId={lessonId} />
}

function LessonRunner({ lessonId }: { lessonId?: string }) {
  const navigate = useNavigate()
  const found = useMemo(() => {
    for (const unit of units) {
      const lesson = unit.lessons.find((l) => l.id === lessonId)
      if (lesson) return { unit, lesson }
    }
    return null
  }, [lessonId])

  const [session, setSession] = useState(() => S.startSession(found?.lesson.exercises ?? []))
  const [feedback, setFeedback] = useState<{ correct: boolean } | null>(null)
  const finished = S.isFinished(session)

  useEffect(() => {
    if (finished && found) void completeLesson(found.unit, found.lesson, S.score(session))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- save exactly once, when the lesson ends
  }, [finished])

  if (!found) return <p>Lição não encontrada. <Link to="/trilha" className="underline">Voltar</Link></p>
  const { lesson } = found
  const exercise = S.current(session)
  const full = exercise ? fullSentence(exercise) : null

  if (finished) {
    const pct = Math.round(S.score(session) * 100)
    return (
      <main className="flex flex-col items-center gap-6 pt-10 text-center">
        <div className="animate-pop text-6xl" aria-hidden>🎉</div>
        <h1 className="text-3xl font-black">Lição concluída!</h1>
        <p className="text-lg">Você acertou <strong>{pct}%</strong> de primeira.</p>
        <p className="text-slate-600 dark:text-slate-400">{lesson.vocab.length} palavras novas foram para os seus cards.</p>
        <button type="button" onClick={() => navigate('/trilha')}
          className="min-h-14 w-full rounded-2xl bg-indigo-700 text-lg font-extrabold text-white dark:bg-indigo-500 dark:text-slate-950">
          Voltar à trilha
        </button>
      </main>
    )
  }

  return (
    <main className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <Link to="/trilha" aria-label="Sair da lição" className="flex size-11 items-center justify-center rounded-full text-2xl hover:bg-slate-200 dark:hover:bg-slate-800">×</Link>
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" role="progressbar" aria-valuenow={Math.round(S.progress(session) * 100)} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-indigo-500 transition-all duration-500" style={{ width: `${S.progress(session) * 100}%` }} />
        </div>
        <span className="min-w-12 text-right text-sm font-bold text-slate-600 dark:text-slate-400">{Math.min(session.index + 1, session.queue.length)} de {session.queue.length}</span>
      </div>
      <p className="-mb-3 text-xs font-bold uppercase tracking-widest text-indigo-700 dark:text-indigo-300">{lesson.title}</p>

      {exercise && (
        <ExerciseView
          key={`${exercise.id}-${session.index}`}
          exercise={exercise}
          locked={feedback !== null}
          onAnswer={(correct) => setFeedback({ correct })}
        />
      )}

      {feedback && exercise && (
        <section
          role="status"
          className={`fixed inset-x-0 bottom-0 mx-auto flex max-w-md flex-col gap-3 rounded-t-3xl p-5 shadow-2xl ${feedback.correct ? 'animate-pop bg-emerald-100 text-emerald-950 dark:bg-emerald-900 dark:text-emerald-50' : 'bg-rose-100 text-rose-950 dark:bg-rose-900 dark:text-rose-50'}`}
        >
          <p className="text-xl font-bold">{feedback.correct ? pick(cheers, session.index) : pick(encouragements, session.index)}</p>
          {!feedback.correct && (
            <>
              <p>Resposta certa: <strong>{exercise.answer}</strong></p>
              {!session.retried.includes(exercise.id) && <p className="text-sm">Essa volta no final da lição para você tentar de novo.</p>}
              <p>{exercise.explanationPt}</p>
            </>
          )}
          {full && (
            <div className="flex flex-col gap-1 rounded-2xl bg-white/60 p-3 dark:bg-slate-950/30">
              <div className="flex items-center justify-between gap-2">
                <p className="text-lg font-semibold">{full}</p>
                <SpeakIcon text={full} />
              </div>
              <TranslationToggle en={full} tone="inherit" />
            </div>
          )}
          <button type="button" autoFocus
            onClick={() => { setSession(S.answer(session, feedback.correct)); setFeedback(null) }}
            className={`min-h-14 rounded-2xl text-lg font-extrabold text-white ${feedback.correct ? 'bg-emerald-700' : 'bg-rose-700'}`}>
            Continuar
          </button>
        </section>
      )}
      {feedback && <div className={full ? 'h-96' : 'h-56'} aria-hidden />}
    </main>
  )
}
