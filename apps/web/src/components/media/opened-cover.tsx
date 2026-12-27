import { ViewTransition, type ReactNode } from 'react'

type OpenedCoverProps = {
  isOpened: boolean
  children: ReactNode
}

export function OpenedCover({ isOpened, children }: OpenedCoverProps) {
  return (
    <ViewTransition
      name={isOpened ? 'opened-cover' : undefined}
      share={isOpened ? 'morph' : 'none'}
      default="none"
    >
      {children}
    </ViewTransition>
  )
}
