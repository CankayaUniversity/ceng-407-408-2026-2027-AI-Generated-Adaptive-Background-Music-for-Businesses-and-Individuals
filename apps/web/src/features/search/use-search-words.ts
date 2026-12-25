import { useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'

import { longestSearch } from '@/lib/limits'
import { writeInAddress } from '@/lib/use-address-choice'

import { cleanWords, followAddress, sendToAddress, type TypedWords } from './typed-words'

const waitAfterTyping = 250

type SearchWords = {
  typed: string
  words: string
  type: (typed: string) => void
  search: (words: string) => void
}

export function useSearchWords(): SearchWords {
  const words = cleanWords(useSearchParams().get('words') ?? '')

  const [state, setState] = useState<TypedWords>({ typed: words, inAddress: words, onTheWay: [] })

  if (state.inAddress !== words) {
    setState(followAddress(state, words))
  }

  const { typed, inAddress, onTheWay } = state
  const wanted = cleanWords(typed)
  const isSent = (onTheWay.at(-1) ?? inAddress) === wanted

  const send = (sent: string) => {
    setState((current) => sendToAddress(current, sent))
    writeInAddress('words', sent)
  }

  useEffect(() => {
    if (isSent) {
      return
    }

    const wait = setTimeout(() => send(wanted), waitAfterTyping)

    return () => clearTimeout(wait)
  }, [isSent, wanted])

  return {
    typed,
    words,
    type: (next) => setState((current) => ({ ...current, typed: next.slice(0, longestSearch) })),
    search: (next) => {
      const cleaned = cleanWords(next)

      setState((current) => ({ ...current, typed: next }))

      if ((onTheWay.at(-1) ?? inAddress) !== cleaned) {
        send(cleaned)
      }
    },
  }
}
