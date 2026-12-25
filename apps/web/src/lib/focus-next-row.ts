export function focusNextRow(button: HTMLElement) {
  const row = button.closest('li')
  const neighbor = row?.nextElementSibling ?? row?.previousElementSibling
  const place = [...(row?.querySelectorAll('button') ?? [])].findIndex((other) => other === button)
  const next = neighbor?.querySelectorAll('button')[place]

  if (next) {
    next.focus({ preventScroll: true })
  } else {
    row?.parentElement?.focus({ preventScroll: true })
  }
}
