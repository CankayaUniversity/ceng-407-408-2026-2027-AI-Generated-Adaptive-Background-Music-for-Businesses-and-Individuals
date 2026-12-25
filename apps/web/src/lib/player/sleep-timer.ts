import type { SongTime } from './crossfade'
import type { SleepChoice } from './player-state'
import type { StateAccess } from './player-tools'
import type { Sound } from './sound'

const fadeSeconds = 20

export function createSleepTimer(
  { get, set }: StateAccess,
  findSound: () => Sound | null,
  pause: () => void,
) {
  let timer: ReturnType<typeof setTimeout> | undefined
  let song: 'ignored' | 'watched' | 'fading' = 'ignored'

  function finish() {
    pause()
    choose('off')
  }

  function startFade() {
    findSound()?.fadeOut(fadeSeconds)
    timer = setTimeout(finish, fadeSeconds * 1000)
  }

  function choose(choice: SleepChoice) {
    set({ sleep: choice })
    clearTimeout(timer)
    findSound()?.endFadeOut()
    song = choice === 'song' ? 'watched' : 'ignored'

    if (choice !== 'off' && choice !== 'song') {
      timer = setTimeout(startFade, (Number(choice) * 60 - fadeSeconds) * 1000)
    }
  }

  return {
    choose,
    watchAgain: () => {
      if (get().sleep === 'song') {
        choose('song')
      }
    },
    follow: ({ position, length }: SongTime) => {
      const left = length - position

      if (song === 'watched' && left <= fadeSeconds) {
        song = 'fading'
        findSound()?.fadeOut(left)
      }
    },
  }
}
