import Link from 'next/link'
import { useTranslations } from 'next-intl'

import { Avatar } from '@/components/avatar'
import { EmptyState } from '@/components/empty-state'
import { PlaylistCover } from '@/components/playlist-cover'
import { Rows } from '@/components/rows'
import { writePersonAddress, writePlaylistAddress } from '@/lib/addresses'
import type { Schema } from '@/lib/api/schema-type'

import { chooseResults, hasResults, type ResultKind } from './result-kinds'
import styles from './search-results.module.css'
import { SongResult } from './song-result'

type SearchResultsProps = {
  results: Schema<'SearchResults'>
  words: string
  kind: ResultKind
  onChoose: () => void
}

export function SearchResults({ results, words, kind, onChoose }: SearchResultsProps) {
  const text = useTranslations()
  const shown = chooseResults(results, kind)

  if (!hasResults(shown)) {
    return (
      <EmptyState
        look="quiet"
        title={text('shared.nothingFound', { words })}
        description={text(
          hasResults(results) ? 'search.nothingOfKind' : 'search.nothing.description',
        )}
      />
    )
  }

  return (
    <>
      {shown.songs.length > 0 && (
        <section>
          <h2 className={styles.heading}>{text('shared.songs')}</h2>

          <Rows>
            {shown.songs.map((song, index) => (
              <SongResult
                key={song.id}
                song={song}
                songs={shown.songs}
                index={index}
                onChoose={onChoose}
              />
            ))}
          </Rows>
        </section>
      )}

      {shown.playlists.length > 0 && (
        <section>
          <h2 className={styles.heading}>{text('library.playlists')}</h2>

          <Rows>
            {shown.playlists.map((playlist) => (
              <li className={styles.row} key={playlist.id}>
                <Link
                  className={styles.link}
                  href={writePlaylistAddress(playlist.id)}
                  onNavigate={onChoose}
                >
                  <PlaylistCover songs={playlist.covers} />

                  <span className={styles.text}>
                    <span>{playlist.title}</span>

                    <small>{playlist.maker.name}</small>
                  </span>
                </Link>
              </li>
            ))}
          </Rows>
        </section>
      )}

      {shown.people.length > 0 && (
        <section>
          <h2 className={styles.heading}>{text('shared.people')}</h2>

          <Rows>
            {shown.people.map((person) => (
              <li className={styles.row} key={person.username}>
                <Link
                  className={styles.link}
                  href={writePersonAddress(person.username)}
                  onNavigate={onChoose}
                >
                  <Avatar name={person.name} picture={person.picture} />

                  <span className={styles.text}>
                    <span>{person.name}</span>

                    <small>{`@${person.username}`}</small>
                  </span>
                </Link>
              </li>
            ))}
          </Rows>
        </section>
      )}
    </>
  )
}
