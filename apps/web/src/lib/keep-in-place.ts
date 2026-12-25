import { flushSync } from 'react-dom'

function findScroller(element: HTMLElement): Element {
  const main = element.closest('main')

  return main && main.scrollHeight > main.clientHeight
    ? main
    : (document.scrollingElement ?? document.documentElement)
}

export function keepInPlace(element: HTMLElement, change: () => void) {
  const before = element.getBoundingClientRect().top

  flushSync(change)

  findScroller(element).scrollTop += element.getBoundingClientRect().top - before
}
