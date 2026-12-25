import { useSearchParams } from 'next/navigation'
import { startTransition, useOptimistic } from 'react'

export function writeInAddress(name: string, value: string) {
  const { pathname, search } = window.location
  const params = new URLSearchParams(search)

  if (value === '') {
    params.delete(name)
  } else {
    params.set(name, value)
  }

  window.history.replaceState(null, '', params.size === 0 ? pathname : `${pathname}?${params}`)
}

export function useAddressChoice<Value extends string>(
  name: string,
  choices: readonly Value[],
  usual: Value,
): [Value, (value: Value) => void] {
  const wanted = useSearchParams().get(name)
  const saved = choices.find((choice) => choice === wanted) ?? usual
  const [value, show] = useOptimistic(saved)

  const choose = (chosen: Value) =>
    startTransition(() => {
      show(chosen)
      writeInAddress(name, chosen === usual ? '' : chosen)
    })

  return [value, choose]
}
