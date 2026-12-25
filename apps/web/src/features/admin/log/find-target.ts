import type { Schema } from '@/lib/api/schema-type'

import { readName } from '../read-name'

const serviceActions = ['change_provider', 'test_provider']
const personActions = ['change_role', 'block_account', 'unblock_account', 'delete_account']

export function findTarget(
  { action, target }: Pick<Schema<'AuditEntry'>, 'action' | 'target'>,
  services: Record<string, string>,
): string | null {
  if (serviceActions.includes(action)) {
    return readName(services, target)
  }

  return personActions.includes(action) ? `@${target}` : null
}
