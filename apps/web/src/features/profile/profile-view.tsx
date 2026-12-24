'use client'

import { useState } from 'react'

import { ProfileHeader } from './profile-header'
import type { ProfileTab } from './profile-tab'
import { ProfileTabs } from './profile-tabs'

export function ProfileView() {
  const [tab, setTab] = useState<ProfileTab>('songs')

  return (
    <>
      <ProfileHeader onSelect={setTab} />

      <ProfileTabs tab={tab} onSelect={setTab} />
    </>
  )
}
