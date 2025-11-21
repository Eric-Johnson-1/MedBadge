# ── Stage 1: Install dependencies ─────────────────────────────────────
FROM oven/bun:1 AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

# ── Stage 2: Build (if needed) ────────────────────────────────────────
FROM oven/bun:1 AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# ── Stage 3: Runtime ──────────────────────────────────────────────────
FROM oven/bun:1-slim AS runtime
WORKDIR /app

# Security: run as non-root user
RUN addgroup --system --gid 1001 medbadge && \
    adduser --system --uid 1001 --ingroup medbadge medbadge

# Copy application files
COPY --from=builder --chown=medbadge:medbadge /app/src ./src
COPY --from=builder --chown=medbadge:medbadge /app/assets ./assets
COPY --from=builder --chown=medbadge:medbadge /app/node_modules ./node_modules
COPY --from=builder --chown=medbadge:medbadge /app/package.json ./
COPY --from=builder --chown=medbadge:medbadge /app/tsconfig.json ./

USER medbadge

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD bun run -e "fetch('http://localhost:3001/health').then(r => r.ok ? process.exit(0) : process.exit(1)).catch(() => process.exit(1))"

EXPOSE 3001

CMD ["bun", "run", "src/index.ts"]
