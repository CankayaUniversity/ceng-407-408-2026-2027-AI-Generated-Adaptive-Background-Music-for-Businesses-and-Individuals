import { getTranslations } from 'next-intl/server'

import { ButtonLink } from '@/components/button-link'
import { PageHeader } from '@/components/page-header'
import { EditProfile } from '@/features/users/edit-profile'
import { PictureCard } from '@/features/users/picture-card'
import { createPageTitle } from '@/lib/page-title'
import { requireMe } from '@/lib/session/me'

export const generateMetadata = () => createPageTitle('editProfile')

export default async function EditProfilePage() {
  const text = await getTranslations('pages')
  const me = await requireMe()

  return (
    <>
      <PageHeader title={text('editProfile')}>
        <ButtonLink href="/settings">{text('settings')}</ButtonLink>
      </PageHeader>

      <PictureCard me={me} />

      <EditProfile me={me} />
    </>
  )
}
