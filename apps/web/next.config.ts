import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'

const withTranslations = createNextIntlPlugin('./src/locales/request.ts')

const config: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  typedRoutes: true,
  agentRules: false,
  devIndicators: false,

  experimental: {
    agentUpgrade: false,
  },

  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'Permissions-Policy', value: 'camera=(self), geolocation=(), microphone=()' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
      ],
    },
  ],

  rewrites: async () => [
    {
      source: '/api/:path*',
      destination: 'http://api:8000/api/:path*',
    },
  ],
}

export default withTranslations(config)
