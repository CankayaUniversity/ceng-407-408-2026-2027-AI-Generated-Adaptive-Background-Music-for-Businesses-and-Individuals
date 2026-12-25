import type { ReactNode } from 'react'

import { ListCard } from '@/components/list-card'
import { PeopleList } from '@/components/people-list'
import { api } from '@/lib/api/browser'
import { pageByPage } from '@/lib/api/pages'

import { useProfileTabLabels } from './profile-tab'

type ProfilePeopleProps = {
  username: string
  list: 'followers' | 'following'
  empty: ReactNode
}

export function ProfilePeople({ username, list, empty }: ProfilePeopleProps) {
  const labels = useProfileTabLabels()

  const people = api.useInfiniteQuery(
    'get',
    `/api/users/{username}/${list}`,
    { params: { path: { username } } },
    pageByPage,
  )

  return (
    <ListCard query={people} empty={empty}>
      {(items) => <PeopleList label={labels[list]} people={items} />}
    </ListCard>
  )
}
