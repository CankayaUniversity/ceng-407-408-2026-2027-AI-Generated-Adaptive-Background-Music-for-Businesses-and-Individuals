import { longestSearch } from '@/lib/limits'

export type TypedWords = {
  typed: string
  inAddress: string
  onTheWay: readonly string[]
}

export function cleanWords(words: string): string {
  return words.trim().slice(0, longestSearch)
}

export function sendToAddress(state: TypedWords, words: string): TypedWords {
  return { ...state, onTheWay: [...state.onTheWay, words] }
}

export function followAddress(state: TypedWords, words: string): TypedWords {
  const place = state.onTheWay.indexOf(words)

  if (place === -1) {
    return { typed: words, inAddress: words, onTheWay: [] }
  }

  return { ...state, inAddress: words, onTheWay: state.onTheWay.slice(place + 1) }
}
