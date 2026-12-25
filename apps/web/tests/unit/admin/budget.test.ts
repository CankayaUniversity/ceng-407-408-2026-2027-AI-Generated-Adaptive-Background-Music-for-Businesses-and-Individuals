import { expect, test } from 'vitest'

import {
  findBudgetLevel,
  findBudgetShare,
  readAmount,
} from '../../../src/features/admin/budget/budget-level'

test.each([
  { budget: null, spent: '0', level: 'none' },
  { budget: '0.00', spent: '0', level: 'full' },
  { budget: '50.00', spent: '39.99', level: 'calm' },
  { budget: '50.00', spent: '40.00', level: 'warning' },
  { budget: '50.00', spent: '50.00', level: 'full' },
  { budget: '50.00', spent: '80.00', level: 'full' },
])('$spent of $budget is $level', ({ budget, spent, level }) => {
  const share = findBudgetShare({ monthly_budget: budget, spent_this_month: spent })

  expect(findBudgetLevel(share)).toBe(level)
})

test('the bar is never longer than its track', () => {
  expect(findBudgetShare({ monthly_budget: '10.00', spent_this_month: '25.00' })).toBe(1)
})

test.each([
  { entry: '50', amount: '50' },
  { entry: ' 12,5 ', amount: '12.5' },
  { entry: '12.', amount: '12' },
  { entry: '0.99', amount: '0.99' },
  { entry: '', amount: null },
  { entry: '-5', amount: null },
  { entry: '1.234', amount: null },
  { entry: '1e3', amount: null },
  { entry: '123456789', amount: null },
])('the entry "$entry" is the amount $amount', ({ entry, amount }) => {
  expect(readAmount(entry)).toBe(amount)
})
