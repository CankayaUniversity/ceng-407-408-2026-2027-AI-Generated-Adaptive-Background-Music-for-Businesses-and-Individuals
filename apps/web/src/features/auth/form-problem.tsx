import { ProblemText } from '@/components/problem-text'
import { useProblemText } from '@/lib/api/use-problem-text'

export function FormProblem({ problem }: { problem: unknown }) {
  const describe = useProblemText()

  return <ProblemText>{describe(problem)}</ProblemText>
}
