import type { ReactNode } from 'react'

import { chooseButtonClass } from './button-class'

type FileLinkProps = {
  file: string
  children: ReactNode
}

export function FileLink({ file, children }: FileLinkProps) {
  return (
    <a className={chooseButtonClass()} href={file} download>
      {children}
    </a>
  )
}
