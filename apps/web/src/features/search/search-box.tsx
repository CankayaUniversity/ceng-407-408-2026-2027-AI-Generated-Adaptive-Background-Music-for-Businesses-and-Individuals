'use client'

import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import styles from './search-box.module.css'

export function SearchBox() {
  const text = useTranslations('search')
  const [words, setWords] = useState('')

  return (
    <search className={styles.search}>
      <label className={styles.field}>
        <MagnifyingGlassIcon aria-hidden="true" />

        <input
          className={styles.input}
          type="search"
          aria-label={text('field')}
          placeholder={text('example')}
          value={words}
          onChange={(event) => setWords(event.target.value)}
        />
      </label>

      <p className={styles.result} role="status">
        {words.trim() && text('nothing', { words: words.trim() })}
      </p>
    </search>
  )
}
