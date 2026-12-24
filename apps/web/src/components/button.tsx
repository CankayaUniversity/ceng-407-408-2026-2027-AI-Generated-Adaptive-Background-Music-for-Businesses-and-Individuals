import type { ComponentProps } from 'react'

import { chooseButtonClass, type ButtonLook } from './button-class'

type ButtonProps = Omit<ComponentProps<'button'>, 'className'> & {
  look?: ButtonLook
  isWide?: boolean
}

export function Button({ look, isWide, ...button }: ButtonProps) {
  return <button type="button" {...button} className={chooseButtonClass(look, isWide)} />
}
