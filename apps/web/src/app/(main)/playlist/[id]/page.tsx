import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

import { StructuredData } from '@/components/structured-data'
import { PlaylistView } from '@/features/playlists/playlist-view'
import { readPlaylist } from '@/features/playlists/read-playlist'
import { writePlaylistAddress } from '@/lib/addresses'
import { createShareMetadata } from '@/lib/share-metadata'
import { describePlaylist } from '@/lib/structured-data'

type PlaylistPageProps = PageProps<'/playlist/[id]'>

export async function generateMetadata({ params }: PlaylistPageProps): Promise<Metadata> {
  const text = await getTranslations('shared')
  const playlist = await readPlaylist((await params).id)

  return createShareMetadata({
    name: playlist.title,
    person: playlist.maker.name,
    descriptions: [
      playlist.maker.name,
      text('songCount', { count: playlist.song_count }),
      playlist.description,
    ],
    address: writePlaylistAddress(playlist.id),
    visibility: playlist.visibility,
    type: 'music.playlist',
  })
}

export default async function PlaylistPage({ params }: PlaylistPageProps) {
  const playlist = await readPlaylist((await params).id)

  return (
    <>
      <PlaylistView key={playlist.id} first={playlist} />

      {playlist.visibility === 'public' && (
        <StructuredData describe={(site) => describePlaylist(playlist, site)} />
      )}
    </>
  )
}
