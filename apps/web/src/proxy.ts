import { NextResponse, type NextRequest, type ProxyConfig } from 'next/server'

const isDevelopment = process.env.NODE_ENV === 'development'

function writePolicy(nonce: string): string {
  const developmentScripts = isDevelopment ? " 'unsafe-eval'" : ''
  const developmentStyles = isDevelopment ? " 'unsafe-inline'" : ''

  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${developmentScripts}`,
    `style-src 'self'${developmentStyles}`,
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' blob:",
    "media-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ')
}

export function proxy(request: NextRequest): NextResponse {
  const policy = writePolicy(Buffer.from(crypto.randomUUID()).toString('base64'))

  const requestHeaders = new Headers(request.headers)

  requestHeaders.set('Content-Security-Policy', policy)

  const response = NextResponse.next({ request: { headers: requestHeaders } })

  response.headers.set('Content-Security-Policy', policy)

  return response
}

export const config: ProxyConfig = {
  matcher: '/((?!api/|_next/static/|_next/image).*)',
}
