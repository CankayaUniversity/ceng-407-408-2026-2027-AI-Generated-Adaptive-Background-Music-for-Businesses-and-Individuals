import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

import { Card } from '@/components/card'
import { PageHeader } from '@/components/page-header'
import { StructuredData } from '@/components/structured-data'
import { OwnSong } from '@/features/songs/own-song'
import { readSong } from '@/features/songs/read-song'
import { SimilarSongs } from '@/features/songs/similar-songs'
import { SongCard } from '@/features/songs/song-card'
import { writeSongAddress } from '@/lib/addresses'
import { createShareMetadata } from '@/lib/share-metadata'
import { describeSong } from '@/lib/structured-data'
import { writeTime } from '@/lib/time'

type SongPageProps = PageProps<'/song/[id]'>

export async function generateMetadata({ params }: SongPageProps): Promise<Metadata> {
  const text = await getTranslations('genres')
  const song = await readSong((await params).id)

  return createShareMetadata({
    name: song.title,
    person: song.maker.name,
    descriptions: [song.maker.name, text(song.genre), song.description],
    address: writeSongAddress(song.id),
    visibility: song.visibility,
    type: 'music.song',
  })
}

export default async function SongPage({ params }: SongPageProps) {
  const text = await getTranslations()
  const song = await readSong((await params).id)

  const genre = text(`genres.${song.genre}`)

  const details = [
    writeTime(song.length_ms / 1000),
    genre,
    text('song.tempo', { count: song.tempo }),
    text('song.madeWithAi'),
  ]

  return (
    <>
      <PageHeader title={song.title} description={details.join(' · ')} />

      <SongCard song={song} />

      {song.is_mine && <OwnSong song={song} />}

      <Card title={text('song.described')}>
        <p>{song.description}</p>
      </Card>

      <SimilarSongs songId={song.id} />

      {song.visibility === 'public' && (
        <StructuredData describe={(site) => describeSong(song, genre, site)} />
      )}
    </>
  )
}
