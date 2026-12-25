import type { SoundEvent } from './engine'
import type { PlayerTools, StateAccess } from './player-tools'
import type { Sound } from './sound'

export function createSoundSource(
  { get }: StateAccess,
  createSound: PlayerTools['createSound'],
  report: (event: SoundEvent) => void,
) {
  let sound: Sound | null = null

  function applyVolume() {
    const { volume, isMuted } = get()

    sound?.setVolume(isMuted ? 0 : volume)
  }

  return {
    applyVolume,
    find: () => sound,
    open: (): Sound => {
      if (sound) {
        return sound
      }

      sound = createSound(report)
      applyVolume()

      return sound
    },
  }
}
