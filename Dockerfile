# syntax=docker/dockerfile:1
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:22-bookworm-slim AS run
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0 DATA_DIR=/data
RUN mkdir -p /data/uploads && chown node:node /data /data/uploads
# Начальные данные из Git: при каждой новой сборке образ получает эту копию БД и uploads.
COPY --from=build --chown=node:node /app/data/backups/pre-migration-v1-2026-12-12T08-35-29-849Z.db /data/kronwerk-art.db
COPY --from=build --chown=node:node /app/data/uploads/ /data/uploads/
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
# скрипты: seed (демо-данные), backup-db, create-admin; им нужны lib/schema.mjs, migrations.mjs, password.mjs
COPY --from=build --chown=node:node /app/scripts ./scripts
COPY --from=build --chown=node:node /app/lib/schema.mjs /app/lib/migrations.mjs /app/lib/password.mjs ./lib/
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
