import { useEffect, useState } from 'react'

import { longestSearch } from '@/lib/limits'
import { rememberSearch } from '@/lib/recent-searches'

const waitAfterTyping = 250

export function useSearchWords() {
  const [typed, type] = useState('')
  const [submitted, submit] = useState('')
  const words = typed.trim()

  useEffect(() => {
    if (words === submitted) {
      return
    }

    const wait = setTimeout(() => submit(words), waitAfterTyping)

    return () => clearTimeout(wait)
  }, [words, submitted])

  function search(value: string) {
    const wanted = value.slice(0, longestSearch).trim()

    type(wanted)
    submit(wanted)

    if (wanted) {
      rememberSearch(wanted)
    }
  }

  return { typed, type, words, search, submitted, waiting: words !== submitted }
}
