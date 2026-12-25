import { hasCode } from '@/lib/api/problem'

export function isOldLink(problem: unknown): boolean {
  return hasCode(problem, 'link_ended', 'wrong_input')
}
