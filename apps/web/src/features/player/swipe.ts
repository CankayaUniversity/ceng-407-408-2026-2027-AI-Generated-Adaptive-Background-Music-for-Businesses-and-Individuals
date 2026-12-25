type Swipe = { offset: number; velocity: number }

const farOffset = 80
const fastVelocity = 500

export function findSwipedSong({ offset, velocity }: Swipe): 'next' | 'previous' | null {
  const isFast = Math.abs(velocity) >= fastVelocity && velocity * offset > 0

  if (Math.abs(offset) < farOffset && !isFast) {
    return null
  }

  return offset < 0 ? 'next' : 'previous'
}
