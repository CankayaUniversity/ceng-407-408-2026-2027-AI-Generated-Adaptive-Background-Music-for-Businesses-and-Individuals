import type { Middleware } from 'openapi-fetch'

import { ConnectionProblem, readProblem } from './problem'
import type { paths } from './schema'

const loginPath: keyof paths = '/api/auth/login'

export function stopOnProblem(onSessionEnd?: () => void): Middleware {
  return {
    onResponse: async ({ response, schemaPath }) => {
      if (response.ok) {
        return
      }

      if (response.status === 401 && schemaPath !== loginPath) {
        onSessionEnd?.()
      }

      throw await readProblem(response)
    },

    onError: ({ error }) =>
      error instanceof TypeError
        ? new ConnectionProblem('No connection', { cause: error })
        : undefined,
  }
}
