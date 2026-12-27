import { HeartIcon } from '@heroicons/react/24/solid'
import type { Route } from 'next'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { LoadingRows } from '@/components/loading-rows'
import { PlaylistCover } from '@/components/playlist-cover'
import { PlayingBars } from '@/components/song-list/playing-bars'
import { likedSongsAddress, writePlaylistAddress } from '@/lib/addresses'
import { api } from '@/lib/api/browser'
import { joinPages, pageByPage } from '@/lib/api/pages'
import { usePlayer } from '@/lib/player/player'

import styles from './side-library.module.css'

type SideLinkProps = {
  href: Route
  title: string
  details: string
  children: ReactNode
}

function SideLink({ href, title, details, children }: SideLinkProps) {
  const isOpen = usePathname() === href
  const isPlaying = usePlayer((player) => player.source === href)

  return (
    <li>
      <Link
        className={styles.item}
        href={href}
        title={title}
        aria-current={isOpen ? 'page' : undefined}
        data-playing={isPlaying || undefined}
      >
        {children}

        <span className={styles.texts}>
          <span className={styles.title}>
            {isPlaying && <PlayingBars />}

            {title}
          </span>

          <span className={styles.details}>{details}</span>
        </span>
      </Link>
    </li>
  )
}

export function SidePlaylists() {
  const text = useTranslations()
  const { data } = api.useInfiniteQuery('get', '/api/playlists', {}, pageByPage)

  return (
    <>
      <ul className={styles.list}>
        <SideLink
          href={likedSongsAddress}
          title={text('library.titles.liked')}
          details={text('kinds.playlist')}
        >
          <span className={styles.liked}>
            <HeartIcon aria-hidden="true" />
          </span>
        </SideLink>

        {data &&
          joinPages(data).map(({ id, title, maker, covers }) => (
            <SideLink
              key={id}
              href={writePlaylistAddress(id)}
              title={title}
              details={`${text('kinds.playlist')} · ${maker.name}`}
            >
              <span className={styles.picture}>
                <PlaylistCover songs={covers} />
              </span>
            </SideLink>
          ))}
      </ul>

      {!data && <LoadingRows count={3} />}
    </>
  )
}
