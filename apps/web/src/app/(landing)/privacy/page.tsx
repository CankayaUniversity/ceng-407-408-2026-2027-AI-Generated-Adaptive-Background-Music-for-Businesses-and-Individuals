import { LegalDocument, legalMetadata } from '../legal-document'

export function generateMetadata() {
  return legalMetadata('privacy')
}

export default function PrivacyPage() {
  return <LegalDocument topic="privacy" />
}
