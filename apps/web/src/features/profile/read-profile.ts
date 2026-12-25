import { cache } from 'react'

import { readPageData } from '@/lib/api/read-data'
import { serverApi } from '@/lib/api/server'

export const readProfile = cache((username: string) =>
  readPageData(serverApi.GET('/api/users/{username}', { params: { path: { username } } })),
)
