import type { Route } from 'next'

function readFirst(value: string | null): string | undefined {
  return value?.split(',')[0]?.trim()
}

export function readSiteAddress(headers: Headers): URL | null {
  const host = readFirst(headers.get('x-forwarded-host')) ?? headers.get('host')
  const protocol = readFirst(headers.get('x-forwarded-proto')) ?? 'https'

  return URL.parse(`${protocol}://${host}`)
}

export function writeFullAddress(site: URL, address: Route): string {
  return new URL(address, site).href
}
