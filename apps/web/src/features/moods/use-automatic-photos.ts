import { useEffect } from 'react'

import { drawPhoto } from './draw-photo'

export type ReadPhoto = (photo: Blob, signal: AbortSignal) => Promise<void>

export function useAutomaticPhotos(
  video: HTMLVideoElement | undefined,
  seconds: number,
  onPhoto: ReadPhoto,
  onError: (error: unknown) => void,
) {
  useEffect(() => {
    if (!video) {
      return
    }

    const mode = new AbortController()
    let timer: number | undefined

    async function takeNext(source: HTMLVideoElement) {
      const photo = await drawPhoto(source)

      await onPhoto(photo, mode.signal)

      if (!mode.signal.aborted) {
        timer = window.setTimeout(run, seconds * 1000, source)
      }
    }

    function run(source: HTMLVideoElement) {
      takeNext(source).catch(onError)
    }

    run(video)

    return () => {
      mode.abort()
      window.clearTimeout(timer)
    }
  }, [video, seconds, onPhoto, onError])
}
