import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'

import { forgetOwn, readOwn, saveOwn, type Owner } from './own-storage'
import { parseJson } from './parse-json'

const mostSearches = 8

type RecentSearches = {
  owner: Owner
  searches: readonly string[]
}

const recent = createStore<RecentSearches>()(() => ({ owner: null, searches: [] }))

function isTexts(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((text) => typeof text === 'string')
}

export function readSearches(text: string | null): string[] {
  const value = text === null ? [] : parseJson(text)

  return isTexts(value) ? value.slice(0, mostSearches) : []
}

export function addSearch(searches: readonly string[], words: string): string[] {
  const others = searches.filter((other) => other !== words)

  return [words, ...others].slice(0, mostSearches)
}

export function openSearches(owner: Owner) {
  recent.setState({ owner, searches: readSearches(readOwn('searches', owner)) })
}

function save(searches: readonly string[]) {
  if (saveOwn('searches', recent.getState().owner, JSON.stringify(searches))) {
    recent.setState({ searches })
  }
}

export function rememberSearch(words: string) {
  save(addSearch(recent.getState().searches, words))
}

export function forgetSearch(words: string) {
  save(recent.getState().searches.filter((other) => other !== words))
}

export function clearSearchMemory() {
  recent.setState({ searches: [] })
}

export function forgetSearches() {
  clearSearchMemory()
  forgetOwn('searches', recent.getState().owner)
}

export function useRecentSearches(): readonly string[] {
  return useStore(recent, ({ searches }) => searches)
}
