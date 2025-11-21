# ── Stage 1: Install dependencies ─────────────────────────────────────
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json bun.lock ./
# Use npm for Docker (bun not available in node image)
RUN npm ci --omit=dev

# ── Stage 2: Build ────────────────────────────────────────────────────
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ── Stage 3: Runtime ──────────────────────────────────────────────────
FROM node:22-alpine AS runtime
WORKDIR /app

# Security: run as non-root user
RUN addgroup --system --gid 1001 medbadge && \
    adduser --system --uid 1001 -G medbadge medbadge

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Copy standalone output (requires output: "standalone" in next.config.ts)
COPY --from=builder --chown=medbadge:medbadge /app/.next/standalone ./
COPY --from=builder --chown=medbadge:medbadge /app/.next/static ./.next/static
COPY --from=builder --chown=medbadge:medbadge /app/public ./public

USER medbadge

EXPOSE 3000

CMD ["node", "server.js"]
