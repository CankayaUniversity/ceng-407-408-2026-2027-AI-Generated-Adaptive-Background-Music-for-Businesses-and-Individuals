'use client'

import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { IconButton } from './icon-button'
import styles from './search-field.module.css'
import { useEarlyText } from './use-early-text'

type SearchFieldProps = {
  label: string
  example?: string
  longest?: number
  value: string
  onChange: (value: string) => void
  onEnter?: () => void
}

export function SearchField({
  label,
  example,
  longest,
  value,
  onChange,
  onEnter,
}: SearchFieldProps) {
  const text = useTranslations('shared')
  const input = useEarlyText<HTMLInputElement>(value, onChange)

  function clear() {
    onChange('')
    input.current?.focus()
  }

  return (
    <search className={styles.field}>
      <MagnifyingGlassIcon className={styles.icon} aria-hidden="true" />

      <input
        ref={input}
        className={styles.input}
        type="search"
        enterKeyHint="search"
        aria-label={label}
        placeholder={example}
        maxLength={longest}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
            onEnter?.()
          }
        }}
      />

      {value !== '' && <IconButton label={text('clearSearch')} Icon={XMarkIcon} onClick={clear} />}
    </search>
  )
}
