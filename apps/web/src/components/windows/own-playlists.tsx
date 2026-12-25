import { useTranslations } from 'next-intl'

import { LoadingRows } from '@/components/loading-rows'
import { MoreButton } from '@/components/more-button'
import { PlaylistCover } from '@/components/playlist-cover'
import { QueryContent } from '@/components/query-content'
import { Rows } from '@/components/rows'
import { api } from '@/lib/api/browser'
import { joinPages, pageByPage } from '@/lib/api/pages'
import type { Schema } from '@/lib/api/schema-type'

import styles from './own-playlists.module.css'

type OwnPlaylistsProps = {
  isDisabled: boolean
  onChoose: (playlist: Schema<'PlaylistCard'>) => void
}

export function OwnPlaylists({ isDisabled, onChoose }: OwnPlaylistsProps) {
  const text = useTranslations()
  const query = api.useInfiniteQuery('get', '/api/playlists', {}, pageByPage)

  return (
    <div className={styles.list}>
      <QueryContent query={query} loading={<LoadingRows count={3} />}>
        {(data) => {
          const own = joinPages(data).filter((playlist) => playlist.is_mine)

          return own.length === 0 && !query.hasNextPage ? (
            <p>{text('windows.playlist.empty')}</p>
          ) : (
            <Rows label={text('shared.ownPlaylists')}>
              {own.map((playlist) => (
                <li key={playlist.id}>
                  <button
                    type="button"
                    className={styles.playlist}
                    disabled={isDisabled}
                    onClick={() => onChoose(playlist)}
                  >
                    <span className={styles.cover}>
                      <PlaylistCover moods={playlist.covers} />
                    </span>

                    <span className={styles.title}>{playlist.title}</span>

                    <span className={styles.count}>
                      {text('shared.songCount', { count: playlist.song_count })}
                    </span>
                  </button>
                </li>
              ))}
            </Rows>
          )
        }}
      </QueryContent>

      <MoreButton query={query} />
    </div>
  )
}
