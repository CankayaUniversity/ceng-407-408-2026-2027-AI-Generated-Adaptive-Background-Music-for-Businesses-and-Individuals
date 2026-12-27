import { reveal, writeTiming } from './motion'
import { wantsLessMotion } from './wants-less-motion'

export type Point = {
  x: number
  y: number
}

const reasonsToSkip = ['AbortError', 'InvalidStateError', 'TimeoutError']
let activeReveal: ViewTransition | undefined

function ignoreSkipped(error: unknown) {
  if (!(error instanceof DOMException && reasonsToSkip.includes(error.name))) {
    throw error
  }
}

function openCircle({ x, y }: Point) {
  const across = Math.max(x, window.innerWidth - x)
  const down = Math.max(y, window.innerHeight - y)
  const place = `at ${x}px ${y}px`

  document.documentElement.animate(
    { clipPath: [`circle(0px ${place})`, `circle(${Math.hypot(across, down)}px ${place})`] },
    { ...writeTiming(reveal), pseudoElement: '::view-transition-new(theme)' },
  )
}

export async function revealFrom(point: Point, change: () => void) {
  if (wantsLessMotion() || !('startViewTransition' in document)) {
    change()

    return
  }

  const { dataset } = document.documentElement

  dataset.reveal = 'true'

  const transition = document.startViewTransition(change)

  activeReveal = transition

  try {
    await transition.ready.then(() => openCircle(point)).catch(ignoreSkipped)
    await transition.finished
  } finally {
    if (activeReveal === transition) {
      activeReveal = undefined
      delete dataset.reveal
    }
  }
}
