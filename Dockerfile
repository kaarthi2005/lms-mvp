FROM node:22-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
FROM base AS build
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx prisma generate
# Non-secret build-only placeholders; dynamic pages must not query the database at build time.
RUN DATABASE_URL=postgresql://build:build@localhost/build APP_ORIGIN=https://build.invalid CSRF_SECRET=build-only-placeholder-not-a-secret RATE_LIMIT_SECRET=build-only-placeholder-not-a-secret npm run build
FROM build AS migration
USER node
CMD ["npx","prisma","migrate","deploy"]
FROM base AS runtime
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/node_modules/.prisma ./node_modules/.prisma
USER node
EXPOSE 3000
CMD ["node","server.js"]
