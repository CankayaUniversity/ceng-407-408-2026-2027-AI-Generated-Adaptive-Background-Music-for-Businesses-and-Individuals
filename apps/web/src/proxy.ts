import { NextResponse, type NextRequest, type ProxyConfig } from 'next/server'

import { nonceHeader, pageHeader } from './lib/request-headers'
import { emptyStyleHash, messageStyleHash } from './lib/message-style-hash'

const isDevelopment = process.env.NODE_ENV === 'development'

function writePolicy(nonce: string): string {
  const developmentScripts = isDevelopment ? " 'unsafe-eval'" : ''

  const styles = isDevelopment
    ? "'unsafe-inline'"
    : `'nonce-${nonce}' '${emptyStyleHash}' '${messageStyleHash}'`

  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${developmentScripts}`,
    `style-src 'self' ${styles}`,
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' blob:",
    "media-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ')
}

export function proxy(request: NextRequest): NextResponse {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64')
  const policy = writePolicy(nonce)
  const { pathname, search } = request.nextUrl

  const requestHeaders = new Headers(request.headers)

  requestHeaders.set('Content-Security-Policy', policy)
  requestHeaders.set(nonceHeader, nonce)
  requestHeaders.set(pageHeader, pathname + search)

  const response = NextResponse.next({ request: { headers: requestHeaders } })

  response.headers.set('Content-Security-Policy', policy)

  return response
}

export const config: ProxyConfig = {
  matcher: '/((?!_next/static/|_next/image).*)',
}
