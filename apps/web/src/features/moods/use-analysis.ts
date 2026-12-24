import { useCallback, useEffect, useRef, useState } from 'react'

import { analyzePhoto } from './analyze-photo'
import type { Answer, RoomMood } from './read-answer'

function isSameRoom(current: Answer | undefined, next: Answer) {
  return (
    current?.name === 'done' && (next.name !== 'done' || next.mood.level === current.mood.level)
  )
}

export function useAnalysis(photo: Blob | undefined, onDone: () => void) {
  const [sent, setSent] = useState<Blob>()
  const [answer, setAnswer] = useState<Answer>()
  const room = useRef<RoomMood>(undefined)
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

  const clear = useCallback(() => {
    room.current = undefined
    setAnswer(undefined)
  }, [])

  const readAutomatically = useCallback(async (next: Blob, signal: AbortSignal) => {
    const newAnswer = await analyzePhoto(next, signal, room.current)

    if (signal.aborted) {
      return
    }

    if (newAnswer.name === 'done') {
      room.current = newAnswer.mood
    }

    setAnswer((current) => (isSameRoom(current, newAnswer) ? current : newAnswer))
  }, [])

  return { answer, isWaiting, analyze, clear, readAutomatically }
}
