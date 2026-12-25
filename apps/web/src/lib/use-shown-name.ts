import { useState } from 'react'

export function useShownName(name: string, isWaiting: boolean): string {
  const [shown, setShown] = useState(name)

  if (!isWaiting && shown !== name) {
    setShown(name)
  }

  return isWaiting ? shown : name
}
