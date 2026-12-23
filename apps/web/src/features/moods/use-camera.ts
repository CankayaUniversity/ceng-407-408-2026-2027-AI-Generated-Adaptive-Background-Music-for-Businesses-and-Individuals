import { useEffect, useRef, useState } from 'react'

export type CameraProblem = 'blocked' | 'busy' | 'missing'

const problemsByError: Record<string, CameraProblem> = {
  NotAllowedError: 'blocked',
  NotReadableError: 'busy',
}

function stopCamera(stream: MediaStream) {
  stream.getTracks().forEach((track) => track.stop())
}

export function useCamera() {
  const video = useRef<HTMLVideoElement>(null)
  const isShown = useRef(false)

  const [stream, setStream] = useState<MediaStream | null>(null)
  const [hasPicture, setHasPicture] = useState(false)
  const [problem, setProblem] = useState<CameraProblem | null>(null)

  useEffect(() => {
    isShown.current = true

    return () => {
      isShown.current = false
    }
  }, [])

  useEffect(() => {
    if (!stream || !video.current) {
      return
    }

    video.current.srcObject = stream

    return () => stopCamera(stream)
  }, [stream])

  async function start() {
    setProblem(null)
    setHasPicture(false)

    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 } },
      })

      if (isShown.current) {
        setStream(newStream)
      } else {
        stopCamera(newStream)
      }
    } catch (error) {
      const name = error instanceof DOMException ? error.name : ''

      setProblem(problemsByError[name] ?? 'missing')
    }
  }

  function takePhoto(onPhoto: (photo: Blob | null) => void) {
    if (!video.current) {
      return
    }

    const canvas = document.createElement('canvas')

    canvas.width = video.current.videoWidth
    canvas.height = video.current.videoHeight
    canvas.getContext('2d')?.drawImage(video.current, 0, 0)
    canvas.toBlob(onPhoto, 'image/jpeg', 0.85)
  }

  return {
    video,
    isOn: stream !== null,
    hasPicture,
    problem,
    start,
    stop: () => setStream(null),
    showPicture: () => setHasPicture(true),
    takePhoto,
  }
}
