import { privacyAddress, termsAddress } from './addresses'

export const legalLinks = {
  terms: termsAddress,
  privacy: privacyAddress,
  cookies: '/cookies',
  copyright: '/copyright',
  imprint: '/imprint',
} as const

export type LegalTopic = keyof typeof legalLinks

export const complaintAddress = `${legalLinks.copyright}#complaint` as const
