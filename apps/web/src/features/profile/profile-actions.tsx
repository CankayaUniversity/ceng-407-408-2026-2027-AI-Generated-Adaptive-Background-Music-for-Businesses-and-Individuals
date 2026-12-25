import { FlagIcon, PencilSquareIcon, ShareIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { ButtonLink } from '@/components/button-link'
import { FollowButton } from '@/components/follow-button'
import { MemberButton } from '@/components/member-button'
import { openWindow } from '@/components/windows/window-store'
import { editProfileAddress } from '@/lib/addresses'
import type { Schema } from '@/lib/api/schema-type'

import styles from './profile-actions.module.css'

export function ProfileActions({ profile }: { profile: Schema<'Profile'> }) {
  const text = useTranslations()
  const thing = { kind: 'person', person: profile } as const

  return (
    <div className={styles.actions}>
      {profile.is_me ? (
        <ButtonLink href={editProfileAddress}>
          <PencilSquareIcon aria-hidden="true" />

          {text('pages.editProfile')}
        </ButtonLink>
      ) : (
        <FollowButton person={profile} />
      )}

      <Button onClick={() => openWindow({ name: 'share', thing })}>
        <ShareIcon aria-hidden="true" />

        {text('songMenu.share')}
      </Button>

      {!profile.is_me && (
        <MemberButton look="quiet" onClick={() => openWindow({ name: 'report', thing })}>
          <FlagIcon aria-hidden="true" />

          {text('songMenu.report')}
        </MemberButton>
      )}
    </div>
  )
}
