import type { Schema } from '@/lib/api/schema-type'

export type BudgetLevel = 'calm' | 'full' | 'none' | 'warning'

const warningShare = 0.8

export function findBudgetShare({
  monthly_budget: budget,
  spent_this_month: spent,
}: Schema<'Budget'>): number | null {
  if (budget === null) {
    return null
  }

  return Number(budget) === 0 ? 1 : Math.min(Number(spent) / Number(budget), 1)
}

export function findBudgetLevel(share: number | null): BudgetLevel {
  if (share === null) {
    return 'none'
  }

  if (share >= 1) {
    return 'full'
  }

  return share >= warningShare ? 'warning' : 'calm'
}

export function readAmount(entry: string): string | null {
  const amount = entry.trim().replace(',', '.').replace(/\.$/, '')

  return /^\d{1,8}(\.\d{1,2})?$/.test(amount) ? amount : null
}
