import Link from 'next/link'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { PageHero } from '@/components/media/page-hero'
import { PlaylistCover } from '@/components/playlist-cover'
import { usePlayPlaylist } from '@/components/use-play-playlist'
import { writePersonAddress } from '@/lib/addresses'
import type { Schema } from '@/lib/api/schema-type'
import { usePlaylistDetails } from '@/lib/use-playlist-details'

import styles from './playlist-header.module.css'

type PlaylistHeaderProps = {
  playlist: Schema<'PlaylistDetails'>
  children: ReactNode
}

function PersonLink({ person, children }: { person: Schema<'Maker'>; children: ReactNode }) {
  return (
    <Link className={styles.person} href={writePersonAddress(person.username)}>
      {children}
    </Link>
  )
}

export function PlaylistHeader({ playlist, children }: PlaylistHeaderProps) {
  const text = useTranslations()
  const details = usePlaylistDetails(playlist)
  const { isPlaying } = usePlayPlaylist(playlist)
  const { maker, first_maker: firstMaker, covers } = playlist
  const isCopy = firstMaker !== null && firstMaker.username !== maker.username

  return (
    <PageHero
      kind={text('kinds.playlist')}
      title={playlist.title}
      washOf={covers[0]}
      picture={<PlaylistCover songs={covers} isLive={isPlaying} />}
      details={
        <>
          {playlist.description !== '' && <p>{playlist.description}</p>}

          <p className={styles.details}>
            <PersonLink person={maker}>{maker.name}</PersonLink>

            {` · ${details}`}

            {playlist.is_mine && ` · ${text(`visibilities.${playlist.visibility}`)}`}
          </p>

          {isCopy && (
            <p className={styles.details}>
              {text.rich('playlist.firstMaker', {
                name: firstMaker.name,
                person: (name) => <PersonLink person={firstMaker}>{name}</PersonLink>,
              })}
            </p>
          )}
        </>
      }
    >
      {children}
    </PageHero>
  )
}
