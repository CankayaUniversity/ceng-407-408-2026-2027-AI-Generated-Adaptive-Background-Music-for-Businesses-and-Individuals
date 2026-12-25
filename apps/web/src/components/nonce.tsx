'use client'

import { CSPProvider } from '@base-ui/react/csp-provider'
import { createContext, use, useState, type ReactNode } from 'react'

const Nonce = createContext<string | undefined>(undefined)

type NonceProviderProps = {
  nonce: string | undefined
  children: ReactNode
}

export function NonceProvider({ nonce, children }: NonceProviderProps) {
  const [nonceOfDocument] = useState(nonce)

  return (
    <Nonce value={nonceOfDocument}>
      <CSPProvider nonce={nonceOfDocument}>{children}</CSPProvider>
    </Nonce>
  )
}

export function useNonce(): string | undefined {
  return use(Nonce)
}
