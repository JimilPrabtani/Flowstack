# Build context is backend/, so that shared/ is visible. One parameterized
# Dockerfile for every service: SERVICE/PORT come from compose or CI.
# Dependencies install at /app rather than /app/services/<svc> so that both
# the service and shared/ resolve node_modules by Node's upward lookup.
ARG SERVICE
ARG PORT

FROM node:20.18.1-alpine AS builder
ARG SERVICE

WORKDIR /app

COPY services/${SERVICE}/package*.json ./
RUN npm install

COPY tsconfig.base.json ./
COPY shared/ ./shared/
COPY services/${SERVICE}/ ./services/${SERVICE}/

RUN npx tsc --project services/${SERVICE}

FROM node:20.18.1-alpine
ARG SERVICE
ARG PORT
ENV SERVICE=${SERVICE} PORT=${PORT}

WORKDIR /app

COPY services/${SERVICE}/package*.json ./
RUN npm install --omit=dev && npm cache clean --force

COPY --from=builder /app/services/${SERVICE}/dist ./dist

RUN addgroup -g 1001 -S nodejs && adduser -S nodejs -u 1001
USER nodejs

EXPOSE ${PORT}

CMD node dist/services/${SERVICE}/src/index.js
