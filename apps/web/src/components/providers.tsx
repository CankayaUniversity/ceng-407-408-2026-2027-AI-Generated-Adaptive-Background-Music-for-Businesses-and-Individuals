'use client'

import { Tooltip } from '@base-ui/react/tooltip'
import { QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'motion/react'
import { useState, type ReactNode } from 'react'

import { placesToReload } from '@/lib/api/changes'
import { createQueryClient } from '@/lib/api/query-client'
import { useReload } from '@/lib/api/use-reload'

import { useNonce } from './nonce'

function Reload() {
  useReload(placesToReload)

  return null
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient)
  const nonce = useNonce()

  return (
    <QueryClientProvider client={queryClient}>
      <Reload />

      <MotionConfig nonce={nonce} reducedMotion="user">
        <Tooltip.Provider>{children}</Tooltip.Provider>
      </MotionConfig>
    </QueryClientProvider>
  )
}
