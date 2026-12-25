import { useSyncExternalStore } from 'react'

type LinkToken = { name: 'reading' } | { name: 'missing' } | { name: 'given'; token: string }

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)

  return () => window.removeEventListener('hashchange', onChange)
}

export function useLinkToken(): LinkToken {
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => null,
  )

  if (hash === null) {
    return { name: 'reading' }
  }

  const token = hash.slice(1)

  return token === '' ? { name: 'missing' } : { name: 'given', token }
}
