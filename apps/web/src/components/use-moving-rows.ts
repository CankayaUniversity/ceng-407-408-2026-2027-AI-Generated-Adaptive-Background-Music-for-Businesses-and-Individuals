import { useReducedMotion } from 'motion/react'
import { useLayoutEffect, useRef } from 'react'

import { findMovedRows, type RowPlaces } from '@/lib/find-moved-rows'
import { move, writeTiming } from '@/lib/motion'

const timing = writeTiming(move)

type Measure = {
  start: string
  places: RowPlaces<HTMLElement>
}

function measureRows(list: HTMLElement | null): Measure {
  const rows = [...(list?.children ?? [])].filter((row) => row instanceof HTMLElement)
  const isDragging = list?.querySelector('[data-dnd-dragging]') != null

  return {
    start: list?.style.paddingTop ?? '',
    places: new Map(isDragging ? [] : rows.map((row) => [row, row.offsetTop])),
  }
}

export function useMovingRows<List extends HTMLElement>() {
  const list = useRef<List>(null)
  const earlier = useRef<Measure>(null)
  const isCalm = useReducedMotion()

  useLayoutEffect(() => {
    const current = measureRows(list.current)

    if (!isCalm && earlier.current?.start === current.start) {
      findMovedRows(earlier.current.places, current.places).forEach((distance, row) => {
        row.animate([{ transform: `translateY(${distance}px)` }, { transform: 'none' }], {
          ...timing,
          composite: 'add',
        })
      })
    }

    earlier.current = current
  })

  return list
}
