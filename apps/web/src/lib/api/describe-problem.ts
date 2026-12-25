import { ApiProblem, ConnectionProblem } from './problem'

type ProblemTexts = {
  noConnection: string
  unexpected: string
}

export function describeProblem(problem: unknown, texts: ProblemTexts): string {
  if (problem instanceof ConnectionProblem) {
    return texts.noConnection
  }

  if (problem instanceof ApiProblem && problem.message !== '') {
    return problem.message
  }

  return texts.unexpected
}
