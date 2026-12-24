import Link from 'next/link'

import { Logo } from './logo'
import styles from './logo-link.module.css'

export function LogoLink() {
  return (
    <Link className={styles.link} href="/">
      <Logo />
    </Link>
  )
}
