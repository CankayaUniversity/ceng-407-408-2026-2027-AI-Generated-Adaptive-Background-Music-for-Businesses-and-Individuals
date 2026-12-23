import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'

const withTranslations = createNextIntlPlugin('./src/locales/request.ts')

const config: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  typedRoutes: true,
  agentRules: false,

  experimental: {
    agentUpgrade: false,
  },

  rewrites: async () => [
    {
      source: '/api/:path*',
      destination: 'http://api:8000/api/:path*',
    },
  ],
}

export default withTranslations(config)
