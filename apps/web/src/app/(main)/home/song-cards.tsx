import { useTranslations } from 'next-intl'

import { SongsCard } from '@/components/discovery-cards'
import type { Schema } from '@/lib/api/schema-type'

import { QuickSongs } from './quick-songs'

export function SongCards({ lists }: { lists: Schema<'Home'> }) {
  const text = useTranslations()

  const popular = new Set(lists.popular_songs.map((song) => song.id))

  const repeated =
    lists.made_for_you.length === popular.size &&
    lists.made_for_you.every((song) => popular.has(song.id))

  const cards = [
    { title: text('home.forYou'), songs: repeated ? [] : lists.made_for_you },
    { title: text('home.following'), songs: lists.from_people_you_follow },
    { title: text('explore.popular'), songs: lists.popular_songs },
    { title: text('home.mine'), songs: lists.your_songs },
  ].filter(({ songs }) => songs.length > 0)

  return (
    <>
      {lists.recently_played.length > 0 && <QuickSongs songs={lists.recently_played} />}

      {cards.map(({ title, songs }) => (
        <SongsCard key={title} title={title} songs={songs} />
      ))}
    </>
  )
}
