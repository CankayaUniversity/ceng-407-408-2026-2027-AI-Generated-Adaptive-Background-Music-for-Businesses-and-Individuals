import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

import { writeLoginAddress } from '@/lib/addresses'
import { useMe } from '@/lib/session/session-provider'

import { Button } from './button'
import type { ButtonLook } from './button-class'
import { ButtonLink } from './button-link'

type MemberButtonProps = {
  look?: ButtonLook
  onClick: () => void
  children: ReactNode
}

export function MemberButton({ look, onClick, children }: MemberButtonProps) {
  const login = writeLoginAddress(usePathname())

  return useMe() === null ? (
    <ButtonLink look={look} href={login}>
      {children}
    </ButtonLink>
  ) : (
    <Button look={look} onClick={onClick}>
      {children}
    </Button>
  )
}
