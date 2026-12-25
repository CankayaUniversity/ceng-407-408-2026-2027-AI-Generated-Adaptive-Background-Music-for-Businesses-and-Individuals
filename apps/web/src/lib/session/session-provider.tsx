'use client'

import { createContext, use, useEffect, type ReactNode } from 'react'

import type { Schema } from '../api/schema-type'
import { forgetOtherPeople } from '../own-storage'
import { openSearches } from '../recent-searches'

import { leaveWithOtherTabs } from './log-out'

type Me = Schema<'Me'>

const Session = createContext<Me | null>(null)

type SessionProviderProps = {
  me: Me | null
  children: ReactNode
}

export function SessionProvider({ me, children }: SessionProviderProps) {
  const owner = me?.id ?? null

  useEffect(leaveWithOtherTabs, [])

  useEffect(() => {
    forgetOtherPeople(owner)
    openSearches(owner)
  }, [owner])

  return <Session value={me}>{children}</Session>
}

export function useMe(): Me | null {
  return use(Session)
}
