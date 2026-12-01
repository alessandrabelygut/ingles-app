// Interface strings (Portuguese). Study content stays in English inside src/content/.
export const t = {
  appName: 'Inglês na Prática',
  home: {
    greeting: 'Bora estudar hoje?',
    continue: 'Continuar trilha',
    review: 'Revisão do dia',
    privacy: 'Tudo fica salvo só neste aparelho.',
  },
  path: {
    title: 'Sua trilha',
    lessons: (n: number) => `${n} ${n === 1 ? 'lição' : 'lições'}`,
    minutes: (n: number) => `~${n} min`,
  },
  themes: { travel: 'Viagem', daily: 'Dia a dia', work: 'Trabalho' },
} as const
