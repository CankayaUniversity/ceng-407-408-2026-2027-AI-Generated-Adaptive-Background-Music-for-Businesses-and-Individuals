import { usePlayer } from '@/lib/player/player'
import { isActive } from '@/lib/player/player-state'
import type { Song } from '@/lib/player/song'

export function usePlaySong(song: Song, onPlay: () => void) {
  const isCurrent = usePlayer(({ queue }) => queue.current?.song.id === song.id)
  const isPlaying = usePlayer(({ status }) => isActive(status)) && isCurrent
  const toggle = usePlayer((player) => player.toggle)

  return { isCurrent, isPlaying, playOrPause: isCurrent ? toggle : onPlay }
}
