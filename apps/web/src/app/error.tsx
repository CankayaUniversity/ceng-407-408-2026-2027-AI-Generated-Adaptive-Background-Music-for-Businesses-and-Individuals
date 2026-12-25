'use client'

import type { ErrorInfo } from 'next/error'

import { CenteredPage } from '@/components/centered-page'
import { LogoLink } from '@/components/logo-link'
import { PageProblem } from '@/components/page-problem'

export default function ProblemPage({ retry }: ErrorInfo) {
  return (
    <CenteredPage logo={<LogoLink />}>
      <PageProblem onRetry={retry} />
    </CenteredPage>
  )
}
