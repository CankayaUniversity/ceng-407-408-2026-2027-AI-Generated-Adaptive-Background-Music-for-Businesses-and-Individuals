import { LegalDocument, legalMetadata } from '../legal-document'

export function generateMetadata() {
  return legalMetadata('cookies')
}

export default function CookiesPage() {
  return <LegalDocument topic="cookies" />
}
