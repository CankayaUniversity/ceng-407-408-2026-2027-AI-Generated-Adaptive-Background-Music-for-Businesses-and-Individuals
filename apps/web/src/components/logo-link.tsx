'use client'

import Link from 'next/link'

import { homeAddress, landingAddress } from '@/lib/addresses'
import { useMe } from '@/lib/session/session-provider'

import { Logo } from './logo'
import styles from './logo-link.module.css'

export function LogoLink() {
  return (
    <Link className={styles.link} href={useMe() ? homeAddress : landingAddress}>
      <Logo />
    </Link>
  )
}
