import type { Route } from 'next'
import { useParams } from 'next/navigation'

import { writeAdminAddress, type AdminPlace } from '@/lib/addresses'

export function useAdminAddress(): (place: AdminPlace) => Route {
  const { door } = useParams<{ door: string }>()

  return (place) => writeAdminAddress(door, place)
}
