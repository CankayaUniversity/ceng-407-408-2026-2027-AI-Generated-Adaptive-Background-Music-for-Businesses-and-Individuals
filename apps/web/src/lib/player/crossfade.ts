export type SongTime = { position: number; length: number }

const curveSteps = 32

export function findFadeSeconds({ length }: SongTime, wantedSeconds: number): number {
  return Math.min(wantedSeconds, length / 2)
}

export function isFadeDue(time: SongTime, wantedSeconds: number): boolean {
  const left = time.length - time.position

  return wantedSeconds > 0 && left > 0 && left <= findFadeSeconds(time, wantedSeconds)
}

export function drawFade(direction: 'in' | 'out'): Float32Array<ArrayBuffer> {
  return Float32Array.from({ length: curveSteps + 1 }, (_, step) => {
    const angle = ((step / curveSteps) * Math.PI) / 2

    return direction === 'in' ? Math.sin(angle) : Math.cos(angle)
  })
}
