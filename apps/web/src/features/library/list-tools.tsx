import { ArrowsUpDownIcon, CheckIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { Menu } from '@/components/menu'
import { SearchField } from '@/components/search-field'

import { sorts, type Sort } from './arrange'
import styles from './list-tools.module.css'

type ListToolsProps = {
  words: string
  onSearch: (words: string) => void
  sort: Sort
  onSort: (sort: Sort) => void
}

export function ListTools({ words, onSearch, sort, onSort }: ListToolsProps) {
  const text = useTranslations('library')
  const search = text('search')
  const current = text(`sorts.${sort}`)

  return (
    <div className={styles.tools}>
      <SearchField label={search} example={search} value={words} onChange={onSearch} />

      <Menu
        label={text('sort')}
        trigger={
          <Button look="quiet" aria-label={`${text('sort')}: ${current}`}>
            <ArrowsUpDownIcon aria-hidden="true" />

            <span className={styles.order}>{current}</span>
          </Button>
        }
        entries={sorts.map((value) => ({
          label: text(`sorts.${value}`),
          Icon: value === sort ? CheckIcon : undefined,
          onSelect: () => onSort(value),
        }))}
      />
    </div>
  )
}
