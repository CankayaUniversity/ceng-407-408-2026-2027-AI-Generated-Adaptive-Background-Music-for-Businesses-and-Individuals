import type { Schema } from '@/lib/api/schema-type'

import { FollowButton } from './follow-button'
import { PersonRow } from './person-row'
import { Rows } from './rows'

type PeopleListProps = {
  label: string
  people: Schema<'PersonCard'>[]
}

export function PeopleList({ label, people }: PeopleListProps) {
  return (
    <Rows label={label}>
      {people.map((person) => (
        <PersonRow key={person.username} person={person}>
          <FollowButton person={person} />
        </PersonRow>
      ))}
    </Rows>
  )
}
