import { problems as englishProblems, shared as englishTexts } from '@/locales/en.json'
import { app, problems as turkishProblems, shared as turkishTexts } from '@/locales/tr.json'

import { Button } from './button'
import { CenteredPage } from './centered-page'
import { EmptyState } from './empty-state'
import { LogoPicture } from './logo'

const languages = [
  { name: 'tr', problems: turkishProblems, tryAgain: turkishTexts.tryAgain },
  { name: 'en', problems: englishProblems, tryAgain: englishTexts.tryAgain },
]

export function LastProblem({ onRetry }: { onRetry: () => void }) {
  return (
    <CenteredPage logo={<LogoPicture name={app.name} />}>
      {languages.map(({ name, problems, tryAgain }) => (
        <div key={name} lang={name}>
          <EmptyState
            heading="h1"
            title={problems.pageTitle}
            description={problems.pageDescription}
          >
            <Button onClick={onRetry}>{tryAgain}</Button>
          </EmptyState>
        </div>
      ))}
    </CenteredPage>
  )
}
