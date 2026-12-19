# İlmek: tek konteyner (API + derlenmiş PWA). Sır imaja girmez: ortam değişkenleri çalışma anında verilir.
#   docker build -t ilmek .
#   docker run -p 8787:8787 --env-file .env ilmek
FROM node:22-slim AS build
WORKDIR /app
RUN corepack enable
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm --filter @ilmek/web build

FROM node:22-slim
WORKDIR /app/apps/api
ENV NODE_ENV=production PORT=8787 CACHE_DIR=/data/cache
COPY --from=build /app /app
RUN mkdir -p /data/cache && chown -R node:node /data
USER node
EXPOSE 8787
CMD ["node_modules/.bin/tsx", "src/main.ts"]
