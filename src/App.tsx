import { useEffect } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { loadSettings } from './settings'
import { HomeScreen } from './features/home/HomeScreen'
import { PathScreen } from './features/path/PathScreen'
import { LessonScreen } from './features/lesson/LessonScreen'
import { ReviewScreen } from './features/review/ReviewScreen'
import { OnboardingScreen } from './features/onboarding/OnboardingScreen'
import { LevelScreen } from './features/level/LevelScreen'
import { MissionsScreen } from './features/missions/MissionsScreen'
import { MissionScreen } from './features/missions/MissionScreen'
import { DocumentsScreen } from './features/documents/DocumentsScreen'
import { ReaderScreen } from './features/documents/ReaderScreen'
import { GuideScreen } from './features/guide/GuideScreen'
import { SettingsScreen } from './features/settings/SettingsScreen'
import { MyWordsScreen } from './features/words/MyWordsScreen'
import { WordScreen } from './features/words/WordScreen'
import { PhrasebookScreen } from './features/phrasebook/PhrasebookScreen'
import { SeriesScreen } from './features/series/SeriesScreen'
import { EpisodeScreen } from './features/series/EpisodeScreen'
import { DialogueScreen } from './features/series/DialogueScreen'

function useTheme() {
  useEffect(() => {
    const { darkMode } = loadSettings()
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = darkMode === 'dark' || (darkMode === 'system' && media.matches)
      document.documentElement.classList.toggle('dark', dark)
    }
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [])
}

function RequireOnboarding({ children }: { children: React.ReactElement }) {
  const location = useLocation()
  if (!loadSettings().onboarded && location.pathname !== '/boas-vindas') return <Navigate to="/boas-vindas" replace />
  return children
}

export default function App() {
  useTheme()
  return (
    <HashRouter>
      <div className="mx-auto min-h-dvh max-w-md px-4 pb-10 pt-6">
        <RequireOnboarding>
        <Routes>
          <Route path="/" element={<HomeScreen />} />
          <Route path="/trilha" element={<PathScreen />} />
          <Route path="/licao/:lessonId" element={<LessonScreen />} />
          <Route path="/revisao" element={<ReviewScreen />} />
          <Route path="/boas-vindas" element={<OnboardingScreen />} />
          <Route path="/nivel" element={<LevelScreen />} />
          <Route path="/missoes" element={<MissionsScreen />} />
          <Route path="/missao/:missionId" element={<MissionScreen />} />
          <Route path="/documentos" element={<DocumentsScreen />} />
          <Route path="/documento/:docId" element={<ReaderScreen />} />
          <Route path="/guia" element={<GuideScreen />} />
          <Route path="/ajustes" element={<SettingsScreen />} />
          <Route path="/palavras" element={<MyWordsScreen />} />
          <Route path="/palavra/:wordId" element={<WordScreen />} />
          <Route path="/como-digo" element={<PhrasebookScreen />} />
          <Route path="/series" element={<SeriesScreen />} />
          <Route path="/episodio/:episodeId" element={<EpisodeScreen />} />
          <Route path="/dialogo/:dialogueId" element={<DialogueScreen />} />
        </Routes>
        </RequireOnboarding>
      </div>
    </HashRouter>
  )
}
