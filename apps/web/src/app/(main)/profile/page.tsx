import { redirect } from 'next/navigation'

import { writePersonAddress } from '@/lib/addresses'
import { requireMe } from '@/lib/session/me'

export default async function OwnProfilePage() {
  const { username } = await requireMe()

  redirect(writePersonAddress(username))
}
