import { LegalDocument, legalMetadata } from '../legal-document'

export function generateMetadata() {
  return legalMetadata('terms')
}

export default function TermsPage() {
  return <LegalDocument topic="terms" />
}
