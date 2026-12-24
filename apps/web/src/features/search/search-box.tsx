import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import styles from './search-box.module.css'

type SearchBoxProps = {
  value: string
  onChange: (value: string) => void
}

export function SearchBox({ value, onChange }: SearchBoxProps) {
  const text = useTranslations('search')

  return (
    <search>
      <label className={styles.field}>
        <MagnifyingGlassIcon />

        <input
          className={styles.input}
          type="search"
          aria-label={text('field')}
          placeholder={text('example')}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
    </search>
  )
}
