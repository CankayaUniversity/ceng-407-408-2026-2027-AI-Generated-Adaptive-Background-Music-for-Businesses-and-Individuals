import Link from 'next/link'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { PlaylistCover } from '@/components/playlist-cover'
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
  const { maker, first_maker: firstMaker } = playlist
  const isCopy = firstMaker !== null && firstMaker.username !== maker.username

  return (
    <header className={styles.header}>
      <PlaylistCover moods={playlist.covers} />

      <div className={styles.texts}>
        <h1 className={styles.title}>{playlist.title}</h1>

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
      </div>

      <div className={styles.actions}>{children}</div>
    </header>
  )
}
