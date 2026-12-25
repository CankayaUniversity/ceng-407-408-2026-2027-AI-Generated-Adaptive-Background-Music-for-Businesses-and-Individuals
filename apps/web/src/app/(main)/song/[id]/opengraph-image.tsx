import { getTranslations } from 'next-intl/server'

import { ShareCovers } from '@/components/share-covers'
import { createSharePicture, sharePictureSize } from '@/components/share-picture'
import { readSong } from '@/features/songs/read-song'

export const size = sharePictureSize

export const contentType = 'image/png'

type SongPictureProps = {
  params: Promise<{ id: string }>
}

export default async function SongPicture({ params }: SongPictureProps) {
  const text = await getTranslations('genres')
  const song = await readSong((await params).id)

  return createSharePicture({
    title: song.title,
    details: `${song.maker.name} · ${text(song.genre)}`,
    picture: <ShareCovers moods={[song]} />,
  })
}
