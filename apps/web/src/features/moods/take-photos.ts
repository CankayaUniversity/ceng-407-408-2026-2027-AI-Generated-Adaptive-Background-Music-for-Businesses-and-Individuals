import { drawPhoto } from './draw-photo'

type AutomaticPhotos = {
  video: HTMLVideoElement
  seconds: number
  onPhoto: (photo: Blob, signal: AbortSignal) => Promise<void>
  onError: (error: unknown) => void
}

export function takePhotos({ video, seconds, onPhoto, onError }: AutomaticPhotos): () => void {
  const mode = new AbortController()
  let timer: number | undefined

  async function takeNext() {
    const photo = await drawPhoto(video)

    if (!mode.signal.aborted) {
      await onPhoto(photo, mode.signal)
    }

    if (!mode.signal.aborted) {
      timer = window.setTimeout(run, seconds * 1000)
    }
  }

  function run() {
    takeNext().catch(onError)
  }

  run()

  return () => {
    mode.abort()
    window.clearTimeout(timer)
  }
}
