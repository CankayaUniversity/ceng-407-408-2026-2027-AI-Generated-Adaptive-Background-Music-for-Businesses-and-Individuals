import { useEffect, useRef } from 'react'

import { centerInRow } from '@/lib/center-in-row'

export function useCenteredChoice(choice: string | undefined) {
  const row = useRef<HTMLDivElement>(null)
  const shown = useRef<string>(undefined)

  useEffect(() => {
    const chosen = row.current?.querySelector<HTMLElement>(':scope > :has(:checked)')

    if (row.current && chosen && shown.current !== choice) {
      centerInRow(row.current, chosen, shown.current === undefined)
      shown.current = choice
    }
  }, [choice])

  return row
}
