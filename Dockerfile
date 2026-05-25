# -- Builder --
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
# Use npm install instead of npm ci so Docker build doesn't fail
# when package-lock.json briefly lags behind package.json in merges.
RUN npm install --no-audit --no-fund

COPY . .
RUN npm run build

# -- Runner --
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=4000

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

EXPOSE 4000

CMD ["node", "server.js"]
