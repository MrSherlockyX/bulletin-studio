FROM node:22-bookworm-slim AS base

WORKDIR /app

# Dependências de sistema para Prisma e Playwright/Chromium
RUN apt-get update && apt-get install -y --no-install-recommends \
    openssl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci && npx playwright install --with-deps chromium

COPY . .
RUN npx prisma generate && npm run build

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["npm", "start"]
