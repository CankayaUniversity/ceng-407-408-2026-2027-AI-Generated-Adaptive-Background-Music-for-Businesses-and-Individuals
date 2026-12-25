import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { TextField } from '@/components/text-field'
import { useMessages } from '@/components/use-messages'
import { WindowForm } from '@/components/windows/window-form'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'
import { useDraft } from '@/lib/use-draft'

import { FormActions } from '../parts/form-actions'

import { readAmount } from './budget-level'

const readFields = ({ monthly_budget: budget }: Schema<'Budget'>) => ({ amount: budget ?? '' })

export function BudgetForm({ budget }: { budget: Schema<'Budget'> }) {
  const text = useTranslations('admin.budget')
  const shared = useTranslations('shared')
  const { fields, isChanged, change } = useDraft(budget, readFields)
  const { showMessage, showProblem } = useMessages()

  const save = api.useMutation('put', '/api/admin/budget', {
    onSuccess: () => showMessage(text('saved')),
    onError: showProblem,
  })

  const amount = readAmount(fields.amount)
  const isBlank = fields.amount.trim() === ''
  const isWrong = amount === null && !isBlank

  return (
    <WindowForm onSend={() => save.mutate({ body: { monthly_budget: amount } })}>
      <TextField
        label={text('amount')}
        hint={text('amountHint')}
        problem={isWrong ? text('amountProblem') : undefined}
        inputMode="decimal"
        autoComplete="off"
        value={fields.amount}
        onChange={(entry) => change({ amount: entry })}
      />

      <FormActions>
        <Button type="submit" look="primary" disabled={!isChanged || isWrong || save.isPending}>
          {shared('save')}
        </Button>
      </FormActions>
    </WindowForm>
  )
}
