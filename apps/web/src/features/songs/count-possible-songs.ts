import type { Schema } from '@/lib/api/schema-type'

export function countPossibleSongs(allowance: Schema<'SongAllowance'>): number {
  const free = allowance.in_line_at_most - allowance.in_line

  return Math.max(0, Math.min(allowance.left_today, free))
}
