'use client'

import type { ErrorInfo } from 'next/error'

import { PageProblem } from '@/components/page-problem'

export default function ProblemInContent({ retry }: ErrorInfo) {
  return <PageProblem onRetry={retry} />
}
