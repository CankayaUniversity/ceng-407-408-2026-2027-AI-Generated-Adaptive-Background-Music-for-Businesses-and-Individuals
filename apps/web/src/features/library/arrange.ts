export const sorts = ['newest', 'oldest', 'title'] as const

export type Sort = (typeof sorts)[number]

export type Named = {
  title: string
  maker: string
}

type Arrangement<Item> = {
  words: string
  sort: Sort
  language: string
  readNames: (item: Item) => Named
}

export function simplify(text: string): string {
  return text.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i')
}

function order<Item>(
  items: readonly Item[],
  { sort, language, readNames }: Arrangement<Item>,
): Item[] {
  switch (sort) {
    case 'newest':
      return [...items]
    case 'oldest':
      return items.toReversed()

    case 'title': {
      const { compare } = new Intl.Collator(language, { numeric: true })

      return items.toSorted((one, other) => compare(readNames(one).title, readNames(other).title))
    }
  }
}

export function arrange<Item>(items: readonly Item[], arrangement: Arrangement<Item>): Item[] {
  const wanted = simplify(arrangement.words.trim())

  if (!wanted) {
    return order(items, arrangement)
  }

  const fitting = items.filter((item) => {
    const { title, maker } = arrangement.readNames(item)

    return simplify(`${title} ${maker}`).includes(wanted)
  })

  return order(fitting, arrangement)
}
