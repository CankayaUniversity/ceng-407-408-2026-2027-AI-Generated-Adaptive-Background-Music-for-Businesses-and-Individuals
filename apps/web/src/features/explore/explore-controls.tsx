import { ArrowPathIcon, ArrowsUpDownIcon, CheckIcon, FunnelIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useId, useRef, useState } from 'react'

import { Button } from '@/components/button'
import { ChipGroup } from '@/components/chip-group'
import { IconButton } from '@/components/icon-button'
import { Menu } from '@/components/menu'
import { SearchField } from '@/components/search-field'
import { useGenreChoices } from '@/lib/choices'
import { longestSearch } from '@/lib/limits'

import styles from './explore-controls.module.css'
import { orders, type Genre, type Order } from './selection'

type ExploreControlsProps = {
  words: string
  genre: Genre
  order: Order
  onSearch: (words: string) => void
  onGenre: (genre: Genre) => void
  onOrder: (order: Order) => void
  onReset: () => void
}

export function ExploreControls({
  words,
  genre,
  order,
  onSearch,
  onGenre,
  onOrder,
  onReset,
}: ExploreControlsProps) {
  const text = useTranslations()
  const choices = useGenreChoices()
  const panel = useId()
  const filter = useRef<HTMLButtonElement>(null)
  const [expanded, setExpanded] = useState(false)
  const active = genre !== 'all' || words !== '' || order !== 'ranked'
  const sort = text('library.sort')
  const current = text(`explore.${order}`)

  return (
    <header className={styles.header}>
      <h1 className={styles.title}>{text('pages.explore')}</h1>

      <div className={styles.tools}>
        <Button
          ref={filter}
          aria-expanded={expanded}
          aria-controls={panel}
          look={!expanded && genre === 'all' && !words ? undefined : 'primary'}
          onClick={() => setExpanded(!expanded)}
        >
          <FunnelIcon aria-hidden="true" />

          <span>
            {text('explore.filter')}

            {genre !== 'all' && <small className={styles.genre}>{text(`genres.${genre}`)}</small>}
          </span>
        </Button>

        <Menu
          label={sort}
          trigger={
            <Button aria-label={`${sort}: ${current}`}>
              <ArrowsUpDownIcon aria-hidden="true" />

              <span className={styles.order}>{order === 'ranked' ? sort : current}</span>
            </Button>
          }
          entries={orders.map((value) => ({
            label: text(`explore.${value}`),
            Icon: value === order ? CheckIcon : undefined,
            onSelect: () => onOrder(value),
          }))}
        />
      </div>

      {active && (
        <div className={styles.reset}>
          <IconButton
            label={text('explore.reset')}
            Icon={ArrowPathIcon}
            onClick={() => {
              onReset()
              setExpanded(false)
              filter.current?.focus()
            }}
          />
        </div>
      )}

      <div className={styles.search} hidden={!expanded && !words}>
        <SearchField
          label={text('explore.search')}
          example={text('explore.search')}
          longest={longestSearch}
          value={words}
          onChange={onSearch}
        />
      </div>

      <div className={styles.panel} id={panel} hidden={!expanded}>
        <ChipGroup<Genre>
          label={text('explore.genre')}
          type="radio"
          choices={[{ value: 'all', label: text('shared.all') }, ...choices]}
          chosen={[genre]}
          onChange={onGenre}
        />
      </div>
    </header>
  )
}
