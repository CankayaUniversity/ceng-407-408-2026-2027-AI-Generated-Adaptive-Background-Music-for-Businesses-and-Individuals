import { useCallback, useEffect, useReducer, useRef, useState } from 'react'

import { changePlaylist, emptyPlaylist, findUpcoming, mixSongs } from './playlist'
import { findSampleAudio } from './sample-audio'
import type { SongName } from './songs'
import { useSleepTimer } from './use-sleep-timer'
import { useSound } from './use-sound'

export function usePlayerEngine() {
  const [playlist, change] = useReducer(changePlaylist, emptyPlaylist)
  const [volume, setVolume] = useState(0.7)
  const [crossfade, setCrossfade] = useState(0)
  const nextFade = useRef(0)
  const pauseRef = useRef<() => void>(null)
  const onSleep = useCallback(() => pauseRef.current?.(), [])
  const { sleep, setSleep } = useSleepTimer(onSleep)

  const sound = useSound(volume, {
    onTime: (position, duration) => {
      const isEnding = crossfade > 0 && duration > 0 && duration - position <= crossfade
      const canFade = playlist.repeat !== 'one' && sleep !== 'song'

      if (isEnding && canFade && findUpcoming(playlist).length > 0 && nextFade.current === 0) {
        nextFade.current = crossfade
        change({ type: 'next' })
      }
    },
    onEnd: () => {
      if (sleep === 'song') {
        setSleep('off')
      } else if (playlist.repeat === 'one' && playlist.current) {
        sound.toggle()
      } else {
        change({ type: 'next' })
      }
    },
  })

  const { load, isPlaying, toggle } = sound
  const { current, turn } = playlist

  useEffect(() => {
    pauseRef.current = () => {
      if (isPlaying) {
        toggle()
      }
    }
  }, [isPlaying, toggle])

  useEffect(() => {
    if (current) {
      load(findSampleAudio(current), nextFade.current)
      nextFade.current = 0
    }
  }, [current, turn, load])

  const play = (song: SongName) => change({ type: 'play', song })

  const toggleShuffle = () =>
    change({ type: 'shuffle', order: playlist.isShuffle ? null : mixSongs(playlist.anchor) })

  const previous = () => (sound.position > 3 ? sound.seek(0) : change({ type: 'previous' }))

  const next = () => change({ type: 'next' })

  return {
    ...sound,
    playlist,
    change,
    play,
    next,
    previous,
    toggleShuffle,
    volume,
    setVolume,
    crossfade,
    setCrossfade,
    sleep,
    setSleep,
  }
}
