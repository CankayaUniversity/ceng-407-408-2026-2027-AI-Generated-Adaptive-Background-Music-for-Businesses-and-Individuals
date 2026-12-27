import { useSyncExternalStore } from 'react'

const phone = '(width < 48rem)'

function subscribe(onChange: () => void) {
  const query = window.matchMedia(phone)

  query.addEventListener('change', onChange)

  return () => query.removeEventListener('change', onChange)
}

export function usePhoneLayout(): boolean | undefined {
  return useSyncExternalStore<boolean | undefined>(
    subscribe,
    () => window.matchMedia(phone).matches,
    () => undefined,
  )
}

export function useIsPhone(): boolean {
  return usePhoneLayout() ?? false
}
