import { useTranslations } from 'next-intl'

import { SearchField } from '@/components/search-field'
import { Select } from '@/components/select'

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

  return (
    <div className={styles.tools}>
      <SearchField
        label={text('search')}
        example={text('example')}
        value={words}
        onChange={onSearch}
      />

      <Select
        label={text('sort')}
        choices={sorts.map((value) => ({ value, label: text(`sorts.${value}`) }))}
        value={sort}
        onChange={onSort}
      />
    </div>
  )
}
