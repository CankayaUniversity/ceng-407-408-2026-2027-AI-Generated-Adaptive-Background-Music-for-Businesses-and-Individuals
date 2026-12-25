import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { SortableList } from '@/components/sortable/sortable-list'
import { SortableRow } from '@/components/sortable/sortable-row'
import type { Schema } from '@/lib/api/schema-type'

import { ChosenSong } from './chosen-song'
import { ChosenTools } from './chosen-tools'
import styles from './edit-songs.module.css'
import type { Entry } from './entries'
import { moveSong, type PlaylistChange } from './playlist-change'

type EditSongsProps = {
  playlist: Schema<'PlaylistDetails'>
  onChange: (change: PlaylistChange) => void
  onRemove: (songIds: ReadonlySet<string>) => void
}

export function EditSongs({ playlist, onChange, onRemove }: EditSongsProps) {
  const text = useTranslations('playlist')
  const [chosenIds, setChosenIds] = useState<ReadonlySet<string>>(new Set())
  const chosen = playlist.entries.filter((entry) => chosenIds.has(entry.song_id))

  const choose = (songId: string, isChosen: boolean) =>
    setChosenIds((earlier) => {
      const others = new Set(earlier)

      others.delete(songId)

      return isChosen ? new Set([...others, songId]) : others
    })

  const showSong = (entry: Entry) => (
    <ChosenSong
      entry={entry}
      isChosen={chosenIds.has(entry.song_id)}
      onChoose={(isChosen) => choose(entry.song_id, isChosen)}
    />
  )

  return (
    <div>
      <ChosenTools
        playlist={playlist}
        chosen={chosen}
        onChooseAll={(isChosen) =>
          setChosenIds(new Set(isChosen ? playlist.entries.map((entry) => entry.song_id) : []))
        }
        onRemove={() => {
          setChosenIds(new Set())
          onRemove(new Set(chosen.map((entry) => entry.song_id)))
        }}
      />

      {playlist.is_mine ? (
        <SortableList
          label={text('songs')}
          onMove={(id, place) => onChange(moveSong(String(id), place))}
        >
          {playlist.entries.map((entry, place) => (
            <SortableRow
              key={entry.song_id}
              id={entry.song_id}
              title={entry.song?.title ?? text('hiddenSong')}
              place={place}
            >
              {showSong(entry)}
            </SortableRow>
          ))}
        </SortableList>
      ) : (
        <ul className={styles.songs} aria-label={text('songs')}>
          {playlist.entries.map((entry) => (
            <li key={entry.song_id}>{showSong(entry)}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
