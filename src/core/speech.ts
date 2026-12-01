// Pronunciation through the browser's Web Speech API (works offline when the device has an English voice).

export function speechAvailable(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

function pickVoice(lang: string): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices()
  return (
    voices.find((v) => v.lang === lang && v.localService) ??
    voices.find((v) => v.lang === lang) ??
    voices.find((v) => v.lang.startsWith('en'))
  )
}

export function speak(text: string, lang: 'en-US' | 'en-GB' = 'en-US', rate = 0.95): void {
  if (!speechAvailable()) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = lang
  u.rate = rate
  const voice = pickVoice(lang)
  if (voice) u.voice = voice
  window.speechSynthesis.speak(u)
}

/** Reads several sentences in a row. Returns a function that stops the reading. */
export function speakAll(texts: string[], lang: 'en-US' | 'en-GB' = 'en-US', onDone?: () => void, rate = 0.95): () => void {
  if (!speechAvailable() || texts.length === 0) {
    onDone?.()
    return () => {}
  }
  let stopped = false
  window.speechSynthesis.cancel()
  const voice = pickVoice(lang)
  texts.forEach((text, i) => {
    const u = new SpeechSynthesisUtterance(text)
    u.lang = lang
    u.rate = rate
    if (voice) u.voice = voice
    if (i === texts.length - 1) u.onend = () => { if (!stopped) onDone?.() }
    window.speechSynthesis.speak(u)
  })
  return () => {
    stopped = true
    window.speechSynthesis.cancel()
    onDone?.()
  }
}
