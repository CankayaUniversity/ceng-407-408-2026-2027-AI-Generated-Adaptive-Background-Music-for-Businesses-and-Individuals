import { Cover } from '@/components/cover'
import { usePlayer } from '@/lib/player/player'
import type { Song } from '@/lib/player/song'

export function CurrentCover({ song }: { song: Song }) {
  const isPlaying = usePlayer(({ status }) => status === 'playing')

  return <Cover song={song} isLive={isPlaying} />
}
