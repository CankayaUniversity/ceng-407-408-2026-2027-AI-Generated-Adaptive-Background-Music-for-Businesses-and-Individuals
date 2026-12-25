import { api } from '@/lib/api/browser'

import { findMissingSteps } from './setup-steps'

export function useMissingSteps() {
  const providers = api.useQuery('get', '/api/admin/providers')
  const budget = api.useQuery('get', '/api/admin/budget')
  const mail = api.useQuery('get', '/api/admin/mail')
  const site = api.useQuery('get', '/api/admin/site')
  const queries = [providers, budget, mail, site]
  const failed = queries.find((query) => query.isError)

  const isLoaded =
    providers.data !== undefined &&
    budget.data !== undefined &&
    mail.data !== undefined &&
    site.data !== undefined

  return {
    data: isLoaded
      ? findMissingSteps({
          providers: providers.data,
          budget: budget.data,
          mail: mail.data,
          site: site.data,
        })
      : undefined,
    error: failed?.error,
    isError: failed !== undefined,
    refetch: () =>
      Promise.all(queries.filter((query) => query.isError).map((query) => query.refetch())),
  }
}
