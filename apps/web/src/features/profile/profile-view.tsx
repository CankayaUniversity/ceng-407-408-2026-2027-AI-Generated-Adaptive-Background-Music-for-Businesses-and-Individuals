'use client'

import { useTranslations } from 'next-intl'

import { Tabs } from '@/components/tabs'
import type { Schema } from '@/lib/api/schema-type'
import { useAddressChoice } from '@/lib/use-address-choice'

import { ProfileHeader } from './profile-header'
import { ProfileList } from './profile-list'
import { profileTabIcons, profileTabs, useProfileTabLabels } from './profile-tab'

export function ProfileView({ profile }: { profile: Schema<'Profile'> }) {
  const text = useTranslations('profile')
  const labels = useProfileTabLabels()
  const [tab, setTab] = useAddressChoice('tab', profileTabs, 'songs')

  const tabs = profileTabs.map((value) => {
    const Icon = profileTabIcons[value]

    return {
      value,
      label: labels[value],
      icon: <Icon aria-hidden="true" />,
      content: <ProfileList profile={profile} tab={value} />,
    }
  })

  return (
    <>
      <ProfileHeader profile={profile} onSelect={setTab} />

      <Tabs label={text('lists')} tabs={tabs} value={tab} onChange={setTab} />
    </>
  )
}
