# Build context is backend/, so that shared/ is visible. One parameterized
# Dockerfile for every service: SERVICE/PORT come from compose or CI.
# Dependencies install at /app rather than /app/services/<svc> so that both
# the service and shared/ resolve node_modules by Node's upward lookup.
ARG SERVICE
ARG PORT

FROM node:22.23.5-alpine AS builder
ARG SERVICE

WORKDIR /app

COPY services/${SERVICE}/package*.json ./
RUN npm install

COPY tsconfig.base.json ./
COPY shared/ ./shared/
COPY services/${SERVICE}/ ./services/${SERVICE}/

RUN npx tsc --project services/${SERVICE}

# Fetch official AWS RDS CA bundle so services verify RDS TLS certificates.
RUN node -e "fetch('https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem').then(r=>{if(!r.ok)throw new Error(r.status);return r.text()}).then(t=>require('fs').writeFileSync('/tmp/rds-global-bundle.pem',t))"

FROM node:22.23.5-alpine
ARG SERVICE
ARG PORT
ENV SERVICE=${SERVICE} PORT=${PORT}

WORKDIR /app

COPY services/${SERVICE}/package*.json ./
RUN npm install --omit=dev && npm cache clean --force

COPY --from=builder /app/services/${SERVICE}/dist ./dist
COPY --from=builder /tmp/rds-global-bundle.pem /etc/ssl/certs/rds-global-bundle.pem
ENV NODE_EXTRA_CA_CERTS=/etc/ssl/certs/rds-global-bundle.pem

RUN addgroup -g 1001 -S nodejs && adduser -S nodejs -u 1001
USER nodejs

EXPOSE ${PORT}

CMD ["sh", "-c", "exec node \"dist/services/${SERVICE}/src/index.js\""]
