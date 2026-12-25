import { parseJson } from '../parse-json'

type ErrorAnswer = {
  code: string
  message: string
}

export class ApiProblem extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, { code, message }: ErrorAnswer) {
    super(message)

    this.status = status
    this.code = code
  }
}

export class ConnectionProblem extends Error {}

export function hasCode(problem: unknown, ...codes: string[]): problem is ApiProblem {
  return problem instanceof ApiProblem && codes.includes(problem.code)
}

export function reportUnknown(problem: unknown) {
  if (!(problem instanceof ApiProblem) && !(problem instanceof ConnectionProblem)) {
    reportError(problem)
  }
}

function isErrorAnswer(value: unknown): value is ErrorAnswer {
  return (
    typeof value === 'object' &&
    value !== null &&
    'code' in value &&
    typeof value.code === 'string' &&
    'message' in value &&
    typeof value.message === 'string'
  )
}

export async function readProblem(response: Response): Promise<ApiProblem> {
  const answer = parseJson(await response.text())

  return new ApiProblem(
    response.status,
    isErrorAnswer(answer) ? answer : { code: 'unexpected', message: '' },
  )
}
