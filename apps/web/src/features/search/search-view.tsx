import { Dialog } from '@base-ui/react/dialog'
import { useTranslations } from 'next-intl'
import { useRef, useState, type KeyboardEvent } from 'react'

import { FilterChips } from '@/components/filter-chips'
import { LoadingCard } from '@/components/loading-card'
import { MovingClose } from '@/components/moving-icon/action-icons'
import { QueryContent } from '@/components/query-content'
import { SearchField } from '@/components/search-field'
import { api } from '@/lib/api/browser'
import { longestSearch } from '@/lib/limits'
import { rememberSearch } from '@/lib/recent-searches'

import { RecentSearches } from './recent-searches'
import { resultKinds, type ResultKind } from './result-kinds'
import { SearchResults } from './search-results'
import styles from './search-view.module.css'
import { useSearchWords } from './use-search-words'

function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
  if (event.nativeEvent.isComposing || event.shiftKey || event.ctrlKey || event.metaKey) {
    return
  }

  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
    return
  }

  const items = Array.from(
    event.currentTarget.querySelectorAll<HTMLElement>('input[type=search], [data-recent], li a'),
  )

  const index = items.findIndex((item) => item === event.target)

  if (index >= 0) {
    const step = event.key === 'ArrowDown' ? 1 : -1

    event.preventDefault()
    items.at((index + step) % items.length)?.focus()
  }
}

export function SearchView({ onClose }: { onClose: () => void }) {
  const text = useTranslations()
  const popup = useRef<HTMLDivElement>(null)
  const field = () => popup.current?.querySelector('input')
  const { typed, type, words, search, waiting, submitted } = useSearchWords()
  const [kind, setKind] = useState<ResultKind>('all')

  const results = api.useQuery(
    'get',
    '/api/search',
    { params: { query: { words: submitted } } },
    { enabled: words !== '' && !waiting },
  )

  const labels = {
    all: text('shared.all'),
    songs: text('shared.songs'),
    playlists: text('library.playlists'),
    people: text('shared.people'),
  }

  return (
    <Dialog.Popup
      ref={popup}
      className={styles.popup}
      aria-label={text('pages.search')}
      initialFocus={field}
      onKeyDown={moveFocus}
    >
      <div className={styles.header}>
        <SearchField
          label={text('search.field')}
          example={text('search.field')}
          longest={longestSearch}
          value={typed}
          onChange={(value) => {
            type(value)

            if (!value.trim()) {
              setKind('all')
            }
          }}
          onEnter={() => search(typed)}
        />

        <Dialog.Close className={styles.close} aria-label={text('shared.closeWindow')}>
          <MovingClose />
        </Dialog.Close>
      </div>

      <div className={styles.body} aria-live="polite" aria-busy={!!words && waiting}>
        {!words ? (
          <RecentSearches
            onSearch={(value) => {
              search(value)
              field()?.focus()
            }}
          />
        ) : (
          <>
            <FilterChips
              label={text('search.filter')}
              choices={resultKinds.map((value) => ({ value, label: labels[value] }))}
              value={kind}
              onChange={setKind}
            />

            {waiting ? (
              <LoadingCard />
            ) : (
              <QueryContent query={results} loading={<LoadingCard />}>
                {(found) => (
                  <SearchResults
                    results={found}
                    words={words}
                    kind={kind}
                    onChoose={() => {
                      rememberSearch(words)
                      onClose()
                    }}
                  />
                )}
              </QueryContent>
            )}
          </>
        )}
      </div>
    </Dialog.Popup>
  )
}
