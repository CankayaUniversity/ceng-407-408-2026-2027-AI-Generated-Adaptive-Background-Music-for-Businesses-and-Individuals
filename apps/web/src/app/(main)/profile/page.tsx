import { ProfileHeader } from '@/features/profile/profile-header'
import { ProfileTabs } from '@/features/profile/profile-tabs'
import { createPageTitle } from '@/lib/page-title'

export const generateMetadata = () => createPageTitle('profile')

export default function ProfilePage() {
  return (
    <>
      <ProfileHeader />

      <ProfileTabs />
    </>
  )
}
