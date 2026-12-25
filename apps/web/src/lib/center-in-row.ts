export function centerInRow(row: HTMLElement, item: HTMLElement, isFirstTime: boolean) {
  const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  row.scrollTo({
    left: item.offsetLeft - (row.clientWidth - item.offsetWidth) / 2,
    behavior: isFirstTime || isCalm ? 'instant' : 'smooth',
  })
}
