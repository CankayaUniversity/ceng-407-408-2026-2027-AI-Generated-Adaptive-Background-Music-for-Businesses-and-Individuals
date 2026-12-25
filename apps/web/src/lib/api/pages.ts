type Page<Item> = {
  items: Item[]
  next: string | null
}

export type ListQuery<Item> = {
  data: { pages: Page<Item>[] } | undefined
  error: unknown
  isError: boolean
  hasNextPage: boolean
  isFetchNextPageError: boolean
  isFetchingNextPage: boolean
  fetchNextPage: () => Promise<unknown>
  refetch: () => Promise<unknown>
}

export const pageByPage = {
  pageParamName: 'cursor',
  initialPageParam: null,
  getNextPageParam: ({ next }: Page<unknown>) => next,
}

export function joinPages<Item>({ pages }: { pages: Page<Item>[] }): Item[] {
  return pages.flatMap(({ items }) => items)
}
