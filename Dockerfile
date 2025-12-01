# Use a newer Node version compatible with better-sqlite3
FROM node:20-alpine AS base

# Install dependencies (build stage)
FROM base AS deps
RUN apk add --no-cache libc6-compat python3 make g++  
WORKDIR /app

COPY package.json yarn.lock* ./
RUN yarn install --frozen-lockfile

# Build the application
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build Next.js application
RUN yarn build

# Production runner
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Create and chown /app so SQLite can write there
RUN mkdir -p /app && chown -R nextjs:nodejs /app

COPY --from=builder --chown=nextjs:nodejs /app/public ./public
RUN mkdir .next && chown -R nextjs:nodejs .next

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000
ARG TASK_IDS
ENV TASK_IDS=$TASK_IDS
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]