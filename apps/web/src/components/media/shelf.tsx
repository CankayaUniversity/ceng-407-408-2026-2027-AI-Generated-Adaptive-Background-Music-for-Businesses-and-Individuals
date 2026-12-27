'use client'

import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline'
import type { Route } from 'next'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useId, type ReactNode } from 'react'

import { IconButton } from '../icon-button'

import styles from './shelf.module.css'
import { useShelf } from './use-shelf'

type ShelfProps<Item> = {
  title: string
  description?: string
  href?: Route
  items: readonly Item[]
  findKey: (item: Item) => string
  children: (item: Item, place: number) => ReactNode
}

export function Shelf<Item>({
  title,
  description,
  href,
  items,
  findKey,
  children,
}: ShelfProps<Item>) {
  const text = useTranslations('navigation')
  const heading = useId()
  const { row, isAtStart, isAtEnd, go } = useShelf(items.length)
  const fits = isAtStart && isAtEnd

  if (items.length === 0) {
    return null
  }

  return (
    <section className={styles.shelf} aria-labelledby={heading}>
      <header className={styles.header}>
        <div>
          <h2 id={heading} className={styles.title}>
            {title}
          </h2>

          {description && <p className={styles.description}>{description}</p>}
        </div>

        <div className={styles.actions}>
          {href && (
            <Link className={styles.all} href={href} aria-label={`${text('seeAll')}: ${title}`}>
              {text('seeAll')}
            </Link>
          )}

          {!fits && (
            <span className={styles.arrows}>
              <IconButton
                label={`${text('earlier')}: ${title}`}
                Icon={ChevronLeftIcon}
                disabled={isAtStart}
                onClick={() => go(-1)}
              />

              <IconButton
                label={`${text('later')}: ${title}`}
                Icon={ChevronRightIcon}
                disabled={isAtEnd}
                onClick={() => go(1)}
              />
            </span>
          )}
        </div>
      </header>

      <ul ref={row} className={styles.row}>
        {items.map((item, place) => (
          <li key={findKey(item)}>{children(item, place)}</li>
        ))}
      </ul>
    </section>
  )
}
