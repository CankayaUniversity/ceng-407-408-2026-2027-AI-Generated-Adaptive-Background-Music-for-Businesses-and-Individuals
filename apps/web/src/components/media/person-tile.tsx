'use client'

import { useTranslations } from 'next-intl'

import { writePersonAddress } from '@/lib/addresses'
import type { Schema } from '@/lib/api/schema-type'

import { Avatar } from '../avatar'
import { createDice } from '../cover-art/dice'
import { palettes } from '../cover-art/palettes'

import { MediaTile } from './media-tile'
import styles from './person-tile.module.css'

const shades = Object.values(palettes)

export function PersonTile({ person }: { person: Schema<'PersonCard'> }) {
  const text = useTranslations('venueTypes')
  const { name, username, picture, venue_type: venue } = person
  const index = Math.floor(createDice(username)() * shades.length)
  const { light, dark } = (shades[index] ?? palettes.sky).wash

  return (
    <MediaTile
      href={writePersonAddress(username)}
      title={name}
      details={venue ? text(venue) : `@${username}`}
      picture={
        <div className={styles.picture} style={{ '--portrait': `light-dark(${light}, ${dark})` }}>
          <Avatar name={name} picture={picture} size="full" />
        </div>
      }
      isRound
    />
  )
}
