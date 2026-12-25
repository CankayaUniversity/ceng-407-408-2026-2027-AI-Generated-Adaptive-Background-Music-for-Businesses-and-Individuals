import { useSyncExternalStore } from 'react'

const phone = '(width < 48rem)'

function subscribe(onChange: () => void) {
  const query = window.matchMedia(phone)

  query.addEventListener('change', onChange)

  return () => query.removeEventListener('change', onChange)
}

export function useIsPhone(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(phone).matches,
    () => false,
  )
}
