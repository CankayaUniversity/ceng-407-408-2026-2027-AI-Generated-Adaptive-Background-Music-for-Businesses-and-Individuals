'use client'

import { CheckIcon, UserPlusIcon } from '@heroicons/react/24/outline'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { writeLoginAddress } from '@/lib/addresses'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'
import { useMe } from '@/lib/session/session-provider'

import { Button } from './button'
import { ButtonLink } from './button-link'
import styles from './follow-button.module.css'
import { useMessages } from './use-messages'

type Choice = {
  before: boolean
  isFollowed: boolean
}

export function FollowButton({ person }: { person: Schema<'PersonCard'> }) {
  const text = useTranslations('shared')
  const pathname = usePathname()
  const isVisitor = useMe() === null
  const { showProblem } = useMessages()
  const [choice, setChoice] = useState<Choice | null>(null)

  const before = person.is_followed
  const isFollowed = choice?.before === before ? choice.isFollowed : before

  const saving = {
    scope: { id: `follow ${person.username}` },
    onError: (problem: unknown) => {
      setChoice(null)
      showProblem(problem)
    },
  }

  const follow = api.useMutation('put', '/api/users/{username}/follow', saving)
  const unfollow = api.useMutation('delete', '/api/users/{username}/follow', saving)

  const change = () => {
    setChoice({ before, isFollowed: !isFollowed })

    const { mutate } = isFollowed ? unfollow : follow

    mutate({ params: { path: { username: person.username } } })
  }

  if (person.is_me) {
    return null
  }

  if (isVisitor) {
    return (
      <ButtonLink href={writeLoginAddress(pathname)} look="primary">
        <UserPlusIcon aria-hidden="true" />

        {text('follow')}
      </ButtonLink>
    )
  }

  return (
    <Button
      look={isFollowed ? undefined : 'primary'}
      aria-label={`${text(isFollowed ? 'followed' : 'follow')}: ${person.name}`}
      onClick={change}
    >
      <span className={styles.states}>
        <span className={styles.state} aria-hidden={isFollowed}>
          <UserPlusIcon aria-hidden="true" />

          {text('follow')}
        </span>

        <span className={styles.state} aria-hidden={!isFollowed}>
          <CheckIcon aria-hidden="true" />

          {text('followed')}
        </span>
      </span>
    </Button>
  )
}
