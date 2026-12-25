import { shortestPassword } from '../../lib/limits'

export function isEmail(value: string): boolean {
  return /^[!-?A-~]+@[!-?A-~]+$/.test(value.trim())
}

export function isLongEnough(password: string): boolean {
  return [...password].length >= shortestPassword
}
