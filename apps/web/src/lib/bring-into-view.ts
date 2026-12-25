function findBehavior(): ScrollBehavior {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
}

export function bringIntoView(element: HTMLElement) {
  const { top } = element.getBoundingClientRect()
  const isInView = top >= 0 && top <= window.innerHeight / 2

  if (!isInView) {
    element.scrollIntoView({ behavior: findBehavior(), block: 'start' })
  }
}

export function keepInView(element: HTMLElement | null) {
  element?.scrollIntoView({ behavior: findBehavior(), block: 'nearest' })
}
