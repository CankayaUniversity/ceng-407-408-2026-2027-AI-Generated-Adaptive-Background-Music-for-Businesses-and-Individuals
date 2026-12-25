import { ArrowRightEndOnRectangleIcon } from '@heroicons/react/24/outline'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'

import type { MenuLink } from '@/components/page-link'
import { writeLoginAddress } from '@/lib/addresses'

export function useLoginLink(): MenuLink {
  const text = useTranslations('pages')
  const href = writeLoginAddress(usePathname())

  return {
    page: { href, Icon: ArrowRightEndOnRectangleIcon, OpenIcon: ArrowRightEndOnRectangleIcon },
    label: text('login'),
  }
}
