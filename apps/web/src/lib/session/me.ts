import { headers } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { cache } from 'react'

import {
  homeAddress,
  loginAddress,
  onboardingAddress,
  reportsAddress,
  writeLoginAddress,
} from '../addresses'
import { ApiProblem, hasCode } from '../api/problem'
import { readData } from '../api/read-data'
import type { Schema } from '../api/schema-type'
import { serverApi } from '../api/server'
import { pageHeader } from '../request-headers'

type Me = Schema<'Me'>

type Visitor = { name: 'guest' } | { name: 'blocked'; message: string } | { name: 'person'; me: Me }

export const readVisitor = cache(async (): Promise<Visitor> => {
  try {
    return { name: 'person', me: await readData(serverApi.GET('/api/users/me')) }
  } catch (error) {
    if (error instanceof ApiProblem && error.status === 401) {
      return { name: 'guest' }
    }

    if (hasCode(error, 'blocked')) {
      return { name: 'blocked', message: error.message }
    }

    throw error
  }
})

export async function readMe(): Promise<Me | null> {
  const visitor = await readVisitor()

  switch (visitor.name) {
    case 'guest':
      return null

    case 'blocked':
      return redirect(loginAddress)

    case 'person':
      return visitor.me
  }
}

export async function requireAccount(): Promise<Me> {
  const me = await readMe()

  if (!me) {
    redirect(writeLoginAddress((await headers()).get(pageHeader) ?? homeAddress))
  }

  return me
}

export async function requireMe(): Promise<Me> {
  const me = await requireAccount()

  if (!me.has_finished_onboarding) {
    redirect(onboardingAddress)
  }

  return me
}

export async function requireModerator(): Promise<Me> {
  const me = await requireMe()

  if (me.role === 'user') {
    notFound()
  }

  return me
}

export async function requireAdmin(): Promise<Me> {
  const me = await requireModerator()

  if (me.role === 'moderator') {
    redirect(reportsAddress)
  }

  return me
}
