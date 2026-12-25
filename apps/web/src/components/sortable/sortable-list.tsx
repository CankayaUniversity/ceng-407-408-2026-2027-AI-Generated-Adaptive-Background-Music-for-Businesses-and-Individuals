import { DragDropProvider, type DragEndEvent } from '@dnd-kit/react'
import { isSortable } from '@dnd-kit/react/sortable'
import type { ReactNode } from 'react'

import { useMovingRows } from '@/components/use-moving-rows'

import styles from './sortable-list.module.css'
import { useDragParts } from './use-drag-parts'

type SortableListProps = {
  label?: string
  onMove: (id: number | string, place: number) => void
  children: ReactNode
}

export function SortableList({ label, onMove, children }: SortableListProps) {
  const parts = useDragParts()
  const list = useMovingRows<HTMLUListElement>()

  const finishMove = ({ operation: { source }, canceled }: DragEndEvent) => {
    if (!canceled && isSortable(source) && source.index !== source.initialIndex) {
      onMove(source.id, source.index)
    }
  }

  return (
    <DragDropProvider {...parts} onDragEnd={finishMove}>
      <ul ref={list} className={styles.list} aria-label={label} tabIndex={-1}>
        {children}
      </ul>
    </DragDropProvider>
  )
}
