import { useEffect, useEffectEvent, useRef } from 'react'

export function useEarlyText<Element extends HTMLInputElement | HTMLTextAreaElement>(
  value: string,
  onChange: (value: string) => void,
) {
  const input = useRef<Element>(null)

  const takeEarlyText = useEffectEvent(() => {
    const typed = input.current?.value ?? value

    if (typed !== value) {
      onChange(typed)
    }
  })

  useEffect(() => takeEarlyText(), [])

  return input
}
