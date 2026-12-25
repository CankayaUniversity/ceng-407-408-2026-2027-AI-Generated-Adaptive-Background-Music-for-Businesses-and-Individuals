import { longestUsername, shortestUsername } from '../../lib/limits'

const pattern = new RegExp(`^[a-z0-9_]{${shortestUsername},${longestUsername}}$`)

export function judgeUsername(name: string, ownName: string): 'new' | 'own' | 'wrong' {
  if (name === ownName) {
    return 'own'
  }

  return pattern.test(name) ? 'new' : 'wrong'
}
