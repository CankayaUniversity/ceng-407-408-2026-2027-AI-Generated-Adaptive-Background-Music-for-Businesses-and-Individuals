import { LegalDocument, legalMetadata } from '../legal-document'

export function generateMetadata() {
  return legalMetadata('imprint')
}

export default function ImprintPage() {
  return <LegalDocument topic="imprint" />
}
