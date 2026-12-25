import { useEffect, useState } from 'react'

const timeToSettle = 300

export function useSettledValue<Value>(value: Value): Value {
  const [settled, setSettled] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), timeToSettle)

    return () => clearTimeout(timer)
  }, [value])

  return settled
}
