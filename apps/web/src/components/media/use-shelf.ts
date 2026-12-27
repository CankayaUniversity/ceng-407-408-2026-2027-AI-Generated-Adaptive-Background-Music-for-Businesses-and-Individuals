import { useEffect, useRef, useState } from 'react'

import { wantsLessMotion } from '@/lib/wants-less-motion'

type ShelfPlace = {
  isAtStart: boolean
  isAtEnd: boolean
}

const partOfRow = 0.85
const tolerance = 4

function findPlace(row: HTMLElement): ShelfPlace {
  const rest = row.scrollWidth - row.clientWidth

  return {
    isAtStart: row.scrollLeft <= tolerance,
    isAtEnd: row.scrollLeft >= rest - tolerance,
  }
}

export function useShelf(count: number) {
  const row = useRef<HTMLUListElement>(null)
  const [place, setPlace] = useState<ShelfPlace>({ isAtStart: true, isAtEnd: true })

  useEffect(() => {
    const list = row.current

    if (!list) {
      return
    }

    const update = () =>
      setPlace((old) => {
        const now = findPlace(list)
        const isSame = old.isAtStart === now.isAtStart && old.isAtEnd === now.isAtEnd

        return isSame ? old : now
      })

    const sizes = new ResizeObserver(update)

    sizes.observe(list)
    list.addEventListener('scroll', update, { passive: true })

    return () => {
      sizes.disconnect()
      list.removeEventListener('scroll', update)
    }
  }, [count])

  const go = (direction: -1 | 1) =>
    row.current?.scrollBy({
      left: direction * row.current.clientWidth * partOfRow,
      behavior: wantsLessMotion() ? 'instant' : 'smooth',
    })

  return { row, ...place, go }
}
