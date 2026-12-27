import { MinusCircleIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { LongList } from '@/components/song-list/long-list'
import type { MenuEntry } from '@/components/menu-entry'
import { SongRow } from '@/components/song-list/song-row'
import { writePlaylistAddress } from '@/lib/addresses'
import type { Schema } from '@/lib/api/schema-type'
import { usePlayer } from '@/lib/player/player'

import { listSongs } from './entries'
import { HiddenSong } from './hidden-song'

type SongsToPlayProps = {
  playlist: Schema<'PlaylistDetails'>
  onRemove: (songIds: ReadonlySet<string>) => void
}

export function SongsToPlay({ playlist, onRemove }: SongsToPlayProps) {
  const text = useTranslations('playlist')
  const play = usePlayer((player) => player.play)
  const songs = listSongs(playlist.entries)

  const listOwnEntries = (id: string): MenuEntry[] =>
    playlist.is_mine
      ? [
          {
            label: text('remove'),
            Icon: MinusCircleIcon,
            onSelect: () => onRemove(new Set([id])),
          },
        ]
      : []

  return (
    <LongList label={text('songs')} items={playlist.entries} findKey={(entry) => entry.song_id}>
      {({ song }) =>
        song ? (
          <SongRow
            song={song}
            moreEntries={listOwnEntries(song.id)}
            onPlay={() => play(songs, songs.indexOf(song), writePlaylistAddress(playlist.id))}
          />
        ) : (
          <HiddenSong />
        )
      }
    </LongList>
  )
}
