import { LegalDocument, legalMetadata } from '../legal-document'

export function generateMetadata() {
  return legalMetadata('copyright')
}

export default function CopyrightPage() {
  return <LegalDocument topic="copyright" />
}
