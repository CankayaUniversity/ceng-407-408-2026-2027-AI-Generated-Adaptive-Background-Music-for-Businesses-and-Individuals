'use client'

import { useReload } from '@/lib/api/use-reload'

import { adminPlaces } from './changes'

export function AdminReload() {
  useReload(adminPlaces)

  return null
}
