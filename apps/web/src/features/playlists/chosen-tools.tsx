import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { openWindow } from '@/components/windows/window-store'
import type { Schema } from '@/lib/api/schema-type'

import styles from './edit-songs.module.css'
import { listSongs, type Entry } from './entries'

type ChosenToolsProps = {
  playlist: Schema<'PlaylistDetails'>
  chosen: Entry[]
  onChooseAll: (isChosen: boolean) => void
  onRemove: () => void
}

export function ChosenTools({ playlist, chosen, onChooseAll, onRemove }: ChosenToolsProps) {
  const text = useTranslations()
  const songs = listSongs(chosen)
  const count = chosen.length
  const isAll = count === playlist.entries.length

  return (
    <div className={styles.tools}>
      <label className={styles.all}>
        <input
          ref={(box) => {
            if (box) {
              box.indeterminate = count > 0 && !isAll
            }
          }}
          type="checkbox"
          className={styles.box}
          checked={isAll}
          onChange={(event) => onChooseAll(event.target.checked)}
        />

        {text('playlist.chooseAll')}
      </label>

      <p className={styles.count} role="status">
        {count > 0 && text('playlist.chosen', { count })}
      </p>

      <div className={styles.actions}>
        <Button
          disabled={songs.length === 0}
          onClick={() => openWindow({ name: 'playlist', songs })}
        >
          {text('songMenu.addToPlaylist')}
        </Button>

        {playlist.is_mine && (
          <Button disabled={count === 0} onClick={onRemove}>
            {text('playlist.remove')}
          </Button>
        )}
      </div>
    </div>
  )
}
