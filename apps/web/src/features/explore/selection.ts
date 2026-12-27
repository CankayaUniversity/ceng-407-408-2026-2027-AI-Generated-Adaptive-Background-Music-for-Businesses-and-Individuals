import type { Schema } from '@/lib/api/schema-type'

export const orders = ['ranked', 'ascending', 'descending'] as const

export type Order = (typeof orders)[number]

export type Genre = Schema<'Genre'> | 'all'

type Selection = Schema<'Explore'>
type Item = Selection[keyof Selection][number]

type Labels = {
  genre: (value: Schema<'Genre'>) => string
  venue: (value: Schema<'VenueType'>) => string
}

function title(item: Item) {
  return 'title' in item ? item.title : item.name
}

export function selectResults(
  selection: Selection,
  words: string,
  order: Order,
  locale: string,
  labels: Labels,
): Selection {
  const normalize = (value: string) =>
    value.toLocaleLowerCase(locale).normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i')

  const terms = normalize(words).split(/\s+/).filter(Boolean)
  const { compare } = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' })

  function matches(item: Item) {
    const maker = 'maker' in item ? item.maker : item
    const genre = 'genre' in item ? labels.genre(item.genre) : ''
    const venue = 'venue_type' in item && item.venue_type ? labels.venue(item.venue_type) : ''
    const names = normalize(`${title(item)} ${maker.name} @${maker.username} ${genre} ${venue}`)

    return terms.every((term) => names.includes(term))
  }

  function select<Result extends Item>(items: Result[]): Result[] {
    const found = terms.length ? items.filter(matches) : items

    switch (order) {
      case 'ranked':
        return found
      case 'ascending':
        return found.toSorted((a, b) => compare(title(a), title(b)))
      case 'descending':
        return found.toSorted((a, b) => compare(title(b), title(a)))
    }
  }

  return {
    songs: select(selection.songs),
    playlists: select(selection.playlists),
    people: select(selection.people),
  }
}
