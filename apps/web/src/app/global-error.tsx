'use client'

import dynamic from 'next/dynamic'
import type { ErrorInfo } from 'next/error'

import { font } from './font'

import './globals.css'

const LastProblem = dynamic(() =>
  import('@/components/last-problem').then((file) => file.LastProblem),
)

export default function LastProblemPage({ retry }: ErrorInfo) {
  return (
    <html lang="tr" className={font.className}>
      <body>
        <LastProblem onRetry={retry} />
      </body>
    </html>
  )
}
