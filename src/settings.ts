// User preferences live in localStorage (small, synchronous). Progress lives in IndexedDB.
export interface Settings {
  dailyGoalMinutes: number
  newCardsPerDay: number
  darkMode: 'system' | 'light' | 'dark'
  voice: 'en-US' | 'en-GB'
  defaultCardMode: 'en-pt' | 'pt-en' | 'typing'
  onboarded: boolean
}

export const defaultSettings: Settings = {
  dailyGoalMinutes: 10,
  newCardsPerDay: 10,
  darkMode: 'system',
  voice: 'en-US',
  defaultCardMode: 'en-pt',
  onboarded: false,
}

const KEY = 'ingles-app:settings'

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...defaultSettings, ...JSON.parse(raw) } : defaultSettings
  } catch {
    return defaultSettings
  }
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    // storage unavailable (private mode): settings stay in memory for this session
  }
}
