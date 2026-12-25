import { useTranslations } from 'next-intl'

import { LoadingRows } from '@/components/loading-rows'

import { AuthCard } from './auth-card'

export function LoadingCard({ page }: { page: 'resetPassword' | 'signUp' }) {
  const text = useTranslations('pages')

  return (
    <AuthCard title={text(page)}>
      <LoadingRows count={3} />
    </AuthCard>
  )
}
