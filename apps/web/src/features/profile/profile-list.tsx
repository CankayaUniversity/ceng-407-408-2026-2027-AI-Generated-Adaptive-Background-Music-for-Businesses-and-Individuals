import { useTranslations } from 'next-intl'
import { usePathname } from 'next/navigation'

import { ButtonLink } from '@/components/button-link'
import { EmptyState } from '@/components/empty-state'
import { writeLoginAddress } from '@/lib/addresses'
import type { Schema } from '@/lib/api/schema-type'
import { useMe } from '@/lib/session/session-provider'

import { ProfileEmpty } from './profile-empty'
import { ProfilePeople } from './profile-people'
import { ProfilePlaylists } from './profile-playlists'
import { ProfileSongs } from './profile-songs'
import type { ProfileTab } from './profile-tab'

type ProfileListProps = {
  profile: Schema<'Profile'>
  tab: ProfileTab
}

export function ProfileList({ profile: { username, is_me: isMe }, tab }: ProfileListProps) {
  const text = useTranslations()
  const pathname = usePathname()
  const isVisitor = useMe() === null
  const empty = <ProfileEmpty tab={tab} isMe={isMe} />

  switch (tab) {
    case 'songs':
      return <ProfileSongs username={username} empty={empty} />
    case 'playlists':
      return <ProfilePlaylists username={username} empty={empty} />
    case 'followers':
    case 'following':
      return isVisitor ? (
        <EmptyState
          look="quiet"
          title={text('profile.visitor.title')}
          description={text('profile.visitor.description')}
        >
          <ButtonLink look="primary" href={writeLoginAddress(`${pathname}?tab=${tab}`)}>
            {text('pages.login')}
          </ButtonLink>
        </EmptyState>
      ) : (
        <ProfilePeople username={username} list={tab} empty={empty} />
      )
  }
}
