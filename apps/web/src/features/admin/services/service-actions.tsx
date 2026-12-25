import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'

import { FormActions } from '../parts/form-actions'

import { TestResult } from './test-result'

type ServiceActionsProps = {
  kind: Schema<'SavedProvider'>['settings']['kind']
  isSaved: boolean
  isChanged: boolean
  canSave: boolean
}

export function ServiceActions({ kind, isSaved, isChanged, canSave }: ServiceActionsProps) {
  const text = useTranslations('admin.services')
  const setup = useTranslations('admin.setup')
  const shared = useTranslations('shared')
  const test = api.useMutation('post', '/api/admin/providers/{kind}/test')
  const canTest = isSaved && !isChanged

  return (
    <div>
      <FormActions note={canTest ? undefined : setup('testFirst')}>
        <Button type="submit" look="primary" disabled={!isChanged || !canSave}>
          {shared('save')}
        </Button>

        <Button
          disabled={!canTest || test.isPending}
          onClick={() => test.mutate({ params: { path: { kind } } })}
        >
          {text(test.isPending ? 'testing' : 'test')}
        </Button>
      </FormActions>

      <div role="status">{canTest && <TestResult kind={kind} test={test} />}</div>
    </div>
  )
}
