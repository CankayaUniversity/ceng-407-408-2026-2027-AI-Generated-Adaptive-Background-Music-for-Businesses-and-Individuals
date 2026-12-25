import { CenteredPage } from '@/components/centered-page'
import { LogoLink } from '@/components/logo-link'
import { NotFoundMessage } from '@/components/not-found-message'

export default function NotFoundPage() {
  return (
    <CenteredPage logo={<LogoLink />}>
      <NotFoundMessage />
    </CenteredPage>
  )
}
