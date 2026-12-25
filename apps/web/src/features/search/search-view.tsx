'use client'

import { useTranslations } from 'next-intl'

import { FilterChips } from '@/components/filter-chips'
import { LoadingCard } from '@/components/loading-card'
import { QueryContent } from '@/components/query-content'
import { SearchField } from '@/components/search-field'
import { SoftChange } from '@/components/soft-change'
import { Stack } from '@/components/stack'
import { api } from '@/lib/api/browser'
import { longestSearch } from '@/lib/limits'
import { rememberSearch } from '@/lib/recent-searches'
import { useAddressChoice } from '@/lib/use-address-choice'
import { useShownName } from '@/lib/use-shown-name'

import { RecentSearches } from './recent-searches'
import { chooseResults, hasResults, resultKinds } from './result-kinds'
import { SearchResults } from './search-results'
import { cleanWords } from './typed-words'
import { useSearchWords } from './use-search-words'

export function SearchView() {
  const text = useTranslations()
  const { typed, words, type, search } = useSearchWords()
  const [kind, setKind] = useAddressChoice('kind', resultKinds, 'all')

  const results = api.useQuery(
    'get',
    '/api/search',
    { params: { query: { words } } },
    {
      enabled: words !== '',
      placeholderData: (earlier) =>
        earlier && hasResults(chooseResults(earlier, kind)) ? earlier : undefined,
    },
  )

  const shownWords = useShownName(words, results.isPlaceholderData)

  const labels = {
    all: text('shared.all'),
    songs: text('shared.songs'),
    playlists: text('library.playlists'),
    people: text('shared.people'),
  }

  const searchNow = () => {
    const wanted = cleanWords(typed)

    if (wanted !== '') {
      search(wanted)
      rememberSearch(wanted)
    }
  }

  return (
    <Stack>
      <SearchField
        label={text('search.field')}
        example={text('search.example')}
        longest={longestSearch}
        value={typed}
        onChange={type}
        onEnter={searchNow}
      />

      {words === '' ? (
        <RecentSearches onSearch={search} />
      ) : (
        <>
          <FilterChips
            label={text('search.filter')}
            choices={resultKinds.map((value) => ({ value, label: labels[value] }))}
            value={kind}
            onChange={setKind}
          />

          <QueryContent query={results} loading={<LoadingCard />}>
            {(found) => (
              <Stack isWaiting={results.isPlaceholderData} onUse={() => rememberSearch(words)}>
                <SoftChange name={`${kind} ${shownWords}`}>
                  <Stack>
                    <SearchResults results={found} words={words} kind={kind} />
                  </Stack>
                </SoftChange>
              </Stack>
            )}
          </QueryContent>
        </>
      )}
    </Stack>
  )
}
