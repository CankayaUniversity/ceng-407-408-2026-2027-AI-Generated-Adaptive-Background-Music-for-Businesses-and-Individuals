import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import styles from './search-box.module.css'

export function SearchBox() {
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
          disabled
        />
      </label>
    </search>
  )
}
