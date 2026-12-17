# syntax=docker/dockerfile:1

# Pinned by digest; Dependabot (docker ecosystem) bumps it.
FROM node:24-slim@sha256:dc26ae92c9fb15cf6b1d63e20f0944b2efe0f115b20e00be48fb23fceb061c54 AS base
RUN corepack enable && corepack prepare pnpm@12.6.0 --activate

FROM base AS build
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
# Build-only placeholders for SvelteKit's module load-time analysis; real values come from runtime env
RUN BETTER_AUTH_SECRET=build-only-placeholder-not-used-at-runtime BETTER_AUTH_URL=http://localhost:3000 DATABASE_URL=postgres://build:build@localhost:5432/build pnpm build

FROM base AS prod-deps
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --prod

FROM base AS runtime
WORKDIR /app
ENV NODE_ENV=production
# adapter-node caps request bodies at 512K; card statement PDFs (5 MB cap in the upload action) need more.
ENV BODY_SIZE_LIMIT=6M
COPY --from=build /app/build ./build
COPY --from=prod-deps /app/node_modules ./node_modules
COPY package.json ./
COPY drizzle ./drizzle
COPY src/lib/shared/runtime.js src/lib/shared/user-data.js ./src/lib/shared/
COPY scripts/lib/users.js scripts/lib/seed.js ./scripts/lib/
COPY scripts/migrate.js ./scripts/migrate.js
COPY scripts/sync-dev-user.js ./scripts/sync-dev-user.js
COPY scripts/create-user.js ./scripts/create-user.js
COPY scripts/seed-test-user.js ./scripts/seed-test-user.js
ARG GIT_SHA
ENV GIT_SHA=$GIT_SHA
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
	CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["sh", "-c", "node scripts/migrate.js && exec node build"]
