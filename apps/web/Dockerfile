FROM node:26-slim AS packages

WORKDIR /web

ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./

RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund


FROM packages AS development

COPY . .

CMD ["npm", "run", "dev"]


FROM mcr.microsoft.com/playwright:v1.66.1-noble AS browser-tests

WORKDIR /web

COPY --from=packages /web/node_modules/@axe-core ./node_modules/@axe-core
COPY --from=packages /web/node_modules/@playwright ./node_modules/@playwright
COPY --from=packages /web/node_modules/axe-core ./node_modules/axe-core
COPY --from=packages /web/node_modules/playwright ./node_modules/playwright
COPY --from=packages /web/node_modules/playwright-core ./node_modules/playwright-core
COPY playwright.config.ts ./
COPY src/lib/cookie-record.ts src/lib/message-style-hash.ts ./src/lib/
COPY tests/browser ./tests/browser

CMD ["node", "node_modules/@playwright/test/cli.js", "test"]


FROM packages AS build

COPY next.config.ts tsconfig.json ./
COPY public ./public
COPY src ./src

RUN npm run build


FROM node:26-slim AS production

WORKDIR /web

ENV HOSTNAME=0.0.0.0 NODE_ENV=production

COPY --from=build /web/.next/standalone ./
COPY --from=build /web/.next/static ./.next/static
COPY --from=build /web/public ./public

USER node

CMD ["node", "server.js"]
