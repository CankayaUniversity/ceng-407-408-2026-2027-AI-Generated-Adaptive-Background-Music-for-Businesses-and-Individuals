import { useTranslations } from 'next-intl'

import type { Schema } from '@/lib/api/schema-type'

const roles = ['user', 'moderator', 'admin'] as const satisfies readonly Schema<'Role'>[]

export function useRoleChoices() {
  const text = useTranslations('admin.roles')

  return roles.map((value) => ({ value, label: text(value) }))
}
