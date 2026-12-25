import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

import { ProfileView } from '@/features/profile/profile-view'
import { readProfile } from '@/features/profile/read-profile'
import { writePersonAddress } from '@/lib/addresses'
import { createShareMetadata } from '@/lib/share-metadata'

type ProfilePageProps = PageProps<'/profile/[username]'>

export async function generateMetadata({ params }: ProfilePageProps): Promise<Metadata> {
  const { username } = await params
  const { name, bio, song_count: count } = await readProfile(username)
  const text = await getTranslations('profile')
  const description = bio === '' ? text('about', { name, count }) : bio

  return createShareMetadata({
    name,
    person: `@${username}`,
    descriptions: [description],
    address: writePersonAddress(username),
    visibility: 'public',
    type: 'profile',
  })
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  const { username } = await params

  return <ProfileView profile={await readProfile(username)} />
}
