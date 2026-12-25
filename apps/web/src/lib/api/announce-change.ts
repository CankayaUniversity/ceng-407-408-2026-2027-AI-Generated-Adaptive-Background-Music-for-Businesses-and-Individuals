import type { Middleware } from 'openapi-fetch'

import type { Change } from './changes'

type Listener = (change: string) => void

const listeners = new Set<Listener>()

export function listenForChanges(listener: Listener): () => void {
  listeners.add(listener)

  return () => listeners.delete(listener)
}

function tellListeners(change: string) {
  listeners.forEach((listener) => listener(change))
}

export function announceChange(change: Change) {
  tellListeners(change)
}

export const announceChanges: Middleware = {
  onResponse: ({ request, response, schemaPath }) => {
    if (response.ok && request.method !== 'GET') {
      tellListeners(`${request.method.toLowerCase()} ${schemaPath}`)
    }
  },
}
