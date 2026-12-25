import { LoadingRows } from './loading-rows'
import { PlainCard } from './plain-card'

export function LoadingCard({ count }: { count?: number }) {
  return (
    <PlainCard>
      <LoadingRows count={count} />
    </PlainCard>
  )
}
