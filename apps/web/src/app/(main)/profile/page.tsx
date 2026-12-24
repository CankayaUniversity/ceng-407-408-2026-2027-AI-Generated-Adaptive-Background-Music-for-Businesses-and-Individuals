import { ProfileView } from '@/features/profile/profile-view'
import { createPageTitle } from '@/lib/page-title'

export const generateMetadata = () => createPageTitle('profile')

export default function ProfilePage() {
  return <ProfileView />
}
