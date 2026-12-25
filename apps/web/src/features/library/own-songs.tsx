import { useTranslations } from 'next-intl'

import { LongList } from '@/components/song-list/long-list'
import type { Schema } from '@/lib/api/schema-type'
import { usePlayer } from '@/lib/player/player'

import { OwnSong } from './own-song'
import { useOwnSongs } from './use-own-songs'

export function OwnSongs({ listed }: { listed: Schema<'SongStatus'>[] }) {
  const text = useTranslations('library')
  const play = usePlayer((player) => player.play)
  const { songs, remove } = useOwnSongs(listed)

  const playFrom = (chosen: Schema<'SongCard'>) => {
    const known = songs.flatMap(({ song }) => song ?? [])
    const place = known.findIndex(({ id }) => id === chosen.id)

    if (place === -1) {
      play([chosen, ...known])
    } else {
      play(known, place)
    }
  }

  return (
    <LongList label={text('titles.mine')} items={songs} findKey={({ id }) => id}>
      {(song) => <OwnSong status={song} onPlay={playFrom} onRemove={() => remove(song.id)} />}
    </LongList>
  )
}
