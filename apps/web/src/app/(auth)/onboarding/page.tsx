import { Onboarding } from '@/features/users/onboarding'
import { createPageTitle } from '@/lib/page-title'
import { requireAccount } from '@/lib/session/me'

export const generateMetadata = () => createPageTitle('onboarding')

export default async function OnboardingPage() {
  return <Onboarding me={await requireAccount()} />
}
