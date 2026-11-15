FROM oven/bun:latest AS base

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app

COPY package.json bun.lock ./
RUN --mount=type=cache,id=bun,target=/root/.bun/install/cache bun install --frozen-lockfile

# Next.js collects completely anonymous telemetry data about general usage.
# Learn more here: https://nextjs.org/telemetry
# Disable telemetry during the build
ENV NEXT_TELEMETRY_DISABLED=1

ARG API_BASE_URL="http://localhost:5500"
ARG STATIC_URL="http://localhost:9000/qct"
ARG APP_URL="https://qct.misonomika.dev"
ARG GIT_HASH="unknown"

ENV NEXT_PUBLIC_API_BASE_URL=${API_BASE_URL}
ENV NEXT_PUBLIC_STATIC_URL=${STATIC_URL}
ENV NEXT_PUBLIC_APP_URL=${APP_URL}
ENV GIT_HASH=${GIT_HASH}

COPY . .
RUN bun run build

# Production image, copy all the files and run application
FROM base AS runner
WORKDIR /app

RUN useradd --system --uid 1001 nextjs

COPY --from=builder /app/next.config.ts ./
COPY --from=builder /app/public ./public
COPY --from=builder /app/node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs ./public/maplibre-gl-worker.mjs
COPY --from=builder /app/package.json ./package.json
COPY --from=builder --chown=nextjs:bun /app/.next/standalone ./
COPY --from=builder --chown=nextjs:bun /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

# Disable telemetry
ENV NEXT_TELEMETRY_DISABLED=1
ENV GIT_HASH=${GIT_HASH}

ENV HOSTNAME="0.0.0.0"
ENV PORT=3000

CMD ["bun", "server.js"]
