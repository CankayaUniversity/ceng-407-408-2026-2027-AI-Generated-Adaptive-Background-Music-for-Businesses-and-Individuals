export type CameraProblem = 'blocked' | 'failed' | 'missing' | 'stopped'

export type CameraState =
  { name: 'off' | 'starting' | CameraProblem } | { name: 'on'; stream: MediaStream }

const problemsByError = new Map<string, CameraProblem>([
  ['AbortError', 'failed'],
  ['NotAllowedError', 'blocked'],
  ['NotFoundError', 'missing'],
  ['NotReadableError', 'failed'],
  ['SecurityError', 'blocked'],
])

export function findCameraProblem(error: unknown): CameraProblem {
  const problem = error instanceof DOMException ? problemsByError.get(error.name) : undefined

  if (!problem) {
    reportError(error)
  }

  return problem ?? 'failed'
}

async function askForStream() {
  return navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'environment', width: { ideal: 1280 } },
  })
}

export function openCamera(onChange: (state: CameraState) => void) {
  let isClosed = false
  let tracks: MediaStreamTrack[] = []

  function close() {
    isClosed = true
    tracks.forEach((track) => track.stop())
  }

  function showStream(stream: MediaStream) {
    tracks = stream.getTracks()

    if (isClosed) {
      close()
    } else {
      tracks.forEach((track) =>
        track.addEventListener('ended', () => onChange({ name: 'stopped' })),
      )

      onChange({ name: 'on', stream })
    }
  }

  function showProblem(error: unknown) {
    if (!isClosed) {
      onChange({ name: findCameraProblem(error) })
    }
  }

  askForStream().then(showStream, showProblem)

  return close
}
