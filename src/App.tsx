import { useEffect } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { loadSettings } from './settings'
import { HomeScreen } from './features/home/HomeScreen'
import { PathScreen } from './features/path/PathScreen'
import { LessonScreen } from './features/lesson/LessonScreen'
import { ReviewScreen } from './features/review/ReviewScreen'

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

export default function App() {
  useTheme()
  return (
    <HashRouter>
      <div className="mx-auto min-h-dvh max-w-md px-4 pb-10 pt-6">
        <Routes>
          <Route path="/" element={<HomeScreen />} />
          <Route path="/trilha" element={<PathScreen />} />
          <Route path="/licao/:lessonId" element={<LessonScreen />} />
          <Route path="/revisao" element={<ReviewScreen />} />
        </Routes>
      </div>
    </HashRouter>
  )
}
