# Image de PRODUCTION du client Vite (Headcase). Contexte = racine du monorepo.
#   docker build -f packages/client/Dockerfile --build-arg VITE_WS_URL=wss://... -t headcase-client .

# --- Build : install workspace + build statique (VITE_WS_URL bakée au build) -----
FROM node:22-bookworm-slim AS build
RUN corepack enable
WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile
# URL WebSocket du serveur, inlinée par Vite (var VITE_*) au moment du build.
ARG VITE_WS_URL
ENV VITE_WS_URL=$VITE_WS_URL
RUN pnpm --filter @headcase/client build

# --- Prod : nginx sert le build statique ----------------------------------------
FROM nginx:alpine AS prod
COPY --from=build /app/packages/client/dist /usr/share/nginx/html
COPY packages/client/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
