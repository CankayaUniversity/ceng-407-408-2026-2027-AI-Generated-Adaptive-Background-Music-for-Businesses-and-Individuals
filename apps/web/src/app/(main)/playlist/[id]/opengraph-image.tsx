import { getTranslations } from 'next-intl/server'

import { ShareCovers } from '@/components/share-covers'
import { createSharePicture, sharePictureSize } from '@/components/share-picture'
import { readPlaylist } from '@/features/playlists/read-playlist'

export const size = sharePictureSize

export const contentType = 'image/png'

type PlaylistPictureProps = {
  params: Promise<{ id: string }>
}

export default async function PlaylistPicture({ params }: PlaylistPictureProps) {
  const text = await getTranslations('shared')
  const playlist = await readPlaylist((await params).id)
  const songCount = text('songCount', { count: playlist.song_count })

  return createSharePicture({
    title: playlist.title,
    details: `${playlist.maker.name} · ${songCount}`,
    picture: <ShareCovers moods={playlist.covers} />,
  })
}
