import { useSyncExternalStore } from 'react'

import { readChoiceCookie, storeChoices, type CookieChoices } from './cookie-record'
import { forgetDisabled } from './own-storage'
import { clearSearchMemory } from './recent-searches'

export type { CookieChoices } from './cookie-record'

const listeners = new Set<() => void>()
const maxDelay = 2_147_483_647

let choices: CookieChoices | null | undefined
let timer: ReturnType<typeof setTimeout> | undefined
let channel: BroadcastChannel | undefined

function refresh() {
  const record = readChoiceCookie()

  if (choices?.searches && !record?.choices.searches) {
    clearSearchMemory()
  }

  choices = record?.choices ?? null
  forgetDisabled(choices)
  clearTimeout(timer)

  if (record && listeners.size) {
    timer = setTimeout(refresh, Math.min(record.expires - Date.now(), maxDelay))
  }

  listeners.forEach((notify) => notify())
}

function subscribe(notify: () => void) {
  const cookies = 'cookieStore' in window ? window.cookieStore : undefined

  listeners.add(notify)

  if (listeners.size === 1) {
    channel = new BroadcastChannel('preferences')
    channel.addEventListener('message', refresh)
    cookies?.addEventListener('change', refresh)
    window.addEventListener('pageshow', refresh)
    document.addEventListener('visibilitychange', refresh)
    refresh()
  }

  return () => {
    listeners.delete(notify)

    if (listeners.size === 0) {
      channel?.close()
      channel = undefined
      clearTimeout(timer)
      cookies?.removeEventListener('change', refresh)
      window.removeEventListener('pageshow', refresh)
      document.removeEventListener('visibilitychange', refresh)
      choices = undefined
    }
  }
}

export function useCookiePreferences(): CookieChoices | null | undefined {
  return useSyncExternalStore(
    subscribe,
    () => choices,
    () => undefined,
  )
}

export function saveCookiePreferences(next: CookieChoices): boolean {
  const saved = storeChoices(next)

  refresh()
  channel?.postMessage('changed')

  return saved
}
