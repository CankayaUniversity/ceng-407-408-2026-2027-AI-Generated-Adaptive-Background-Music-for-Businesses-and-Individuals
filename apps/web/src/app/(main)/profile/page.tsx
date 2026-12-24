import { ProfileCover } from '@/features/profile/profile-cover'
import { ProfileLists } from '@/features/profile/profile-lists'
import { createPageTitle } from '@/lib/page-title'

export const generateMetadata = () => createPageTitle('profile')

export default function ProfilePage() {
  return (
    <>
      <ProfileCover />

      <ProfileLists />
    </>
  )
}
