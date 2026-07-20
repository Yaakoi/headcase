# Image de PRODUCTION du serveur Colyseus (Headcase).
# Contexte de build = racine du monorepo pnpm :
#   docker build -f packages/server/Dockerfile -t headcase-server .

# --- Build : install workspace, bundle serveur (shared inliné via tsup), ---------
#     puis extraction d'un dossier de prod autonome (dist + node_modules prod).
FROM node:22-bookworm-slim AS build
RUN corepack enable
WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @headcase/server build
RUN pnpm --filter @headcase/server deploy --prod /prod/server

# --- Prod : uniquement le dossier autonome (dist/index.js + deps runtime) --------
FROM node:22-bookworm-slim AS prod
ENV NODE_ENV=production
ENV PORT=2567
WORKDIR /app
COPY --from=build /prod/server ./
EXPOSE 2567
CMD ["node", "dist/index.js"]
