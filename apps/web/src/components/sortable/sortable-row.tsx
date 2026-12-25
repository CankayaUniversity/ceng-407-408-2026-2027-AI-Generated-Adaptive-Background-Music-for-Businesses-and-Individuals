import { useSortable } from '@dnd-kit/react/sortable'
import { Bars2Icon } from '@heroicons/react/24/outline'
import { clsx } from 'clsx'
import { useReducedMotion } from 'motion/react'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { move, writeTiming } from '@/lib/motion'

import styles from './sortable-row.module.css'

const timing = writeTiming(move)

type SortableRowProps = {
  id: number | string
  title: string
  place: number
  children: ReactNode
}

export function SortableRow({ id, title, place, children }: SortableRowProps) {
  const text = useTranslations('move')
  const isCalm = useReducedMotion()

  const { ref, handleRef, isDragging, isDropping } = useSortable({
    id,
    index: place,
    data: { title },
    transition: isCalm ? null : timing,
  })

  return (
    <li ref={ref} className={clsx(styles.row, (isDragging || isDropping) && styles.taken)}>
      <button
        ref={handleRef}
        type="button"
        className={styles.handle}
        aria-label={`${text('label')}: ${title}`}
        aria-roledescription={text('label')}
        data-base-ui-swipe-ignore
      >
        <Bars2Icon aria-hidden="true" />
      </button>

      {children}
    </li>
  )
}
