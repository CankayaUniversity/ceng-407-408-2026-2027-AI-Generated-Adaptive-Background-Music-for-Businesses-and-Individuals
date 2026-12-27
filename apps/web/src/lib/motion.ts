type Timing = {
  duration: number
  ease: readonly number[]
}

const ease = [0.23, 1, 0.32, 1] as const

export const fade = { duration: 0.24, ease } as const

export const fadeOut = { duration: 0.16, ease } as const

export const move = { duration: 0.24, ease: [0.77, 0, 0.175, 1] } as const

export const reveal = { duration: 0.6, ease: [0.77, 0, 0.175, 1] } as const

export const spring = { type: 'spring', duration: 0.5, bounce: 0.3 } as const

export const glide = { type: 'spring', duration: 0.4, bounce: 0.15 } as const

export function writeTiming({ duration, ease: curve }: Timing) {
  return { duration: duration * 1000, easing: `cubic-bezier(${curve.join(', ')})` }
}
