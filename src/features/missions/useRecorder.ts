import { useRef, useState } from 'react'

export function recordingSupported(): boolean {
  return typeof window !== 'undefined' && 'MediaRecorder' in window && !!navigator.mediaDevices?.getUserMedia
}

/** Records audio with MediaRecorder. The blob stays on the device. */
export function useRecorder() {
  const [recording, setRecording] = useState(false)
  const [blob, setBlob] = useState<Blob | null>(null)
  const [error, setError] = useState<string | null>(null)
  const recorder = useRef<MediaRecorder | null>(null)

  const start = async () => {
    setError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const rec = new MediaRecorder(stream)
      const chunks: Blob[] = []
      rec.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data)
      rec.onstop = () => {
        setBlob(new Blob(chunks, { type: rec.mimeType || 'audio/webm' }))
        stream.getTracks().forEach((t) => t.stop())
      }
      rec.start()
      recorder.current = rec
      setRecording(true)
    } catch {
      setError('Não consegui acessar o microfone. Verifique a permissão do navegador ou escreva sua resposta.')
    }
  }

  const stop = () => {
    recorder.current?.stop()
    setRecording(false)
  }

  return { recording, blob, setBlob, error, start, stop }
}
