import type {NextConfig} from 'next';
import {PHASE_DEVELOPMENT_SERVER} from 'next/constants';

/** The demo server (apps/demo) that answers /api and serves the generated songs. */
const DEMO_SERVER = process.env.DEMO_SERVER ?? 'http://localhost:8000';

export default function config(phase: string): NextConfig {
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    return {
      cacheComponents: true,
      partialPrefetching: true,
      // Planning five songs takes the LLM about 20 s; the default proxy timeout is 30 s.
      experimental: {proxyTimeout: 120_000},
      async rewrites() {
        return [
          {source: '/api/:path*', destination: `${DEMO_SERVER}/api/:path*`},
          {source: '/tracks/:path*', destination: `${DEMO_SERVER}/tracks/:path*`},
        ];
      },
    };
  }

  // `npm run build` writes plain static pages to out/. Serve them from the same
  // origin as the API, since a static export has no rewrites. Cache Components
  // cannot be exported, so it stays off here.
  return {output: 'export', trailingSlash: true};
}
