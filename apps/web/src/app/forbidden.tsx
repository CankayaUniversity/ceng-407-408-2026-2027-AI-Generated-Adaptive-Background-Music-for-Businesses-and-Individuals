import { CenteredPage } from '@/components/centered-page'
import { LogoLink } from '@/components/logo-link'
import { NoAccessMessage } from '@/components/no-access-message'

export default function NoAccessPage() {
  return (
    <CenteredPage logo={<LogoLink />}>
      <NoAccessMessage />
    </CenteredPage>
  )
}
