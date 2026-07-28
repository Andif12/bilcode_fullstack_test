FROM node:20-alpine AS deps
WORKDIR /app

# Copy package descriptors and lockfile
COPY package.json package-lock.json ./

# Install project dependencies
RUN npm ci

FROM node:20-alpine AS builder
WORKDIR /app

# Copy node modules and project source
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build production bundle
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# Copy built assets and runner files
COPY --from=builder /app/next.config.ts ./
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json

EXPOSE 3000

# Start Next.js server
CMD ["npm", "run", "start"]
