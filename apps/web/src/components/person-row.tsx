import Link from 'next/link'
import type { ReactNode } from 'react'

import { writePersonAddress } from '@/lib/addresses'
import type { Schema } from '@/lib/api/schema-type'

import { Avatar } from './avatar'
import styles from './person-row.module.css'

type PersonRowProps = {
  person: Schema<'Maker'>
  children?: ReactNode
}

export function PersonRow({ person, children }: PersonRowProps) {
  return (
    <li className={styles.row}>
      <Link className={styles.person} href={writePersonAddress(person.username)}>
        <Avatar name={person.name} picture={person.picture} />

        <span className={styles.texts}>
          <span className={styles.name}>{person.name}</span>

          <span className={styles.username}>{`@${person.username}`}</span>
        </span>
      </Link>

      {children}
    </li>
  )
}
