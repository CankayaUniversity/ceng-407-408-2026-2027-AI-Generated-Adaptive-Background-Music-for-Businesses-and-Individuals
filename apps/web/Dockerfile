FROM node:26-slim AS packages

WORKDIR /web

ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./

RUN npm ci --no-audit --no-fund


FROM packages AS development

COPY . .

CMD ["npm", "run", "dev"]


FROM mcr.microsoft.com/playwright:v1.66.1-noble AS browser-tests

WORKDIR /web

COPY --from=packages /web/node_modules ./node_modules
COPY playwright.config.ts ./
COPY tests/browser ./tests/browser

CMD ["npx", "playwright", "test"]


FROM development AS build

RUN npm run build


FROM node:26-slim AS production

WORKDIR /web

ENV HOSTNAME=0.0.0.0 NODE_ENV=production

COPY --from=build /web/.next/standalone ./
COPY --from=build /web/.next/static ./.next/static
COPY --from=build /web/public ./public

USER node

CMD ["node", "server.js"]
