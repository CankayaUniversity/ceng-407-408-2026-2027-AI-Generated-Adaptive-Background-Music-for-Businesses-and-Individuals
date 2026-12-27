import { clsx } from 'clsx'
import Image from 'next/image'
import { useLocale } from 'next-intl'

import styles from './avatar.module.css'
import { findInitials } from './initials'

type AvatarProps = {
  name: string
  picture: string | null
  size?: 'full' | 'large' | 'small'
}

export function Avatar({ name, picture, size = 'small' }: AvatarProps) {
  const language = useLocale()

  return (
    <span className={clsx(styles.avatar, styles[size])} aria-hidden="true">
      {picture ? <Image src={picture} alt="" fill unoptimized /> : findInitials(name, language)}
    </span>
  )
}
