import { useTranslations } from 'next-intl'

import { SongsCard } from '@/components/discovery-cards'
import { TwoColumns } from '@/components/two-columns'
import type { Schema } from '@/lib/api/schema-type'

export function SongCards({ lists }: { lists: Schema<'Home'> }) {
  const text = useTranslations()

  const cards = [
    { title: text('home.forYou'), songs: lists.made_for_you },
    { title: text('home.following'), songs: lists.from_people_you_follow },
    { title: text('home.recent'), songs: lists.recently_played },
    { title: text('home.mine'), songs: lists.your_songs },
    { title: text('explore.popular'), songs: lists.popular_songs },
  ].filter(({ songs }) => songs.length > 0)

  if (cards.length === 0) {
    return null
  }

  return (
    <TwoColumns heights="equal">
      {cards.map(({ title, songs }) => (
        <SongsCard key={title} title={title} songs={songs} />
      ))}
    </TwoColumns>
  )
}
