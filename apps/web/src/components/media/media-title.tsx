import { useLinkStatus } from 'next/link'

export function MediaTitle({ title }: { title: string }) {
  const { pending } = useLinkStatus()

  return <span aria-busy={pending}>{title}</span>
}
