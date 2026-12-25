import type { ComponentType, SVGProps } from 'react'

import { Button } from '@/components/button'

type StartButtonProps = {
  label: string
  Icon: ComponentType<SVGProps<SVGSVGElement>>
  isChosen: boolean
  isDisabled?: boolean
  onChoose: () => void
}

export function StartButton({ label, Icon, isChosen, isDisabled, onChoose }: StartButtonProps) {
  return (
    <Button
      look={isChosen ? 'primary' : undefined}
      aria-pressed={isChosen}
      disabled={isDisabled}
      onClick={onChoose}
    >
      <Icon aria-hidden="true" />

      {label}
    </Button>
  )
}
