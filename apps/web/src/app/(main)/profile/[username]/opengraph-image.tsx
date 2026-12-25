import { getLocale } from 'next-intl/server'

import { findInitials } from '@/components/initials'
import { createSharePicture, sharePictureSize } from '@/components/share-picture'
import { readProfile } from '@/features/profile/read-profile'

export const size = sharePictureSize

export const contentType = 'image/png'

const circle = {
  display: 'flex',
  flexShrink: 0,
  alignItems: 'center',
  justifyContent: 'center',
  width: 360,
  height: 360,
  borderRadius: 180,
  background: '#0b4fc4',
  color: '#ffffff',
  fontSize: 150,
} as const

type ProfilePictureProps = {
  params: Promise<{ username: string }>
}

export default async function ProfilePicture({ params }: ProfilePictureProps) {
  const { name, username } = await readProfile((await params).username)

  return createSharePicture({
    title: name,
    details: `@${username}`,
    picture: <div style={circle}>{findInitials(name, await getLocale())}</div>,
  })
}
