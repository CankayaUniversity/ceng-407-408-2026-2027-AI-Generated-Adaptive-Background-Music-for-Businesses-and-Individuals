import { useTranslations } from 'next-intl'

import { describeProblem } from './describe-problem'

export function useProblemText(): (problem: unknown) => string {
  const text = useTranslations('problems')

  return (problem) =>
    describeProblem(problem, { noConnection: text('noConnection'), unexpected: text('unexpected') })
}
