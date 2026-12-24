import { useCallback, useEffect, useState } from 'react'

import { analyzePhoto } from './analyze-photo'
import type { Answer } from './read-answer'

export function useAnalysis(photo: Blob | undefined, onDone: () => void) {
  const [sent, setSent] = useState<Blob>()
  const [answer, setAnswer] = useState<Answer>()
  const isWaiting = sent !== undefined && sent === photo

  useEffect(() => {
    if (!isWaiting) {
      return
    }

    const request = new AbortController()

    void analyzePhoto(sent, request.signal).then((newAnswer) => {
      if (request.signal.aborted) {
        return
      }

      setAnswer(newAnswer)
      setSent(undefined)

      if (newAnswer.name === 'done') {
        onDone()
      }
    })

    return () => request.abort()
  }, [isWaiting, sent, onDone])

  function analyze() {
    setAnswer(undefined)
    setSent(photo)
  }

  const clear = useCallback(() => setAnswer(undefined), [])

  const readAutomatically = useCallback(async (next: Blob, signal: AbortSignal) => {
    const newAnswer = await analyzePhoto(next, signal)

    if (!signal.aborted) {
      setAnswer((current) => (current?.name === 'done' ? current : newAnswer))
    }
  }, [])

  return { answer, isWaiting, analyze, clear, readAutomatically }
}
