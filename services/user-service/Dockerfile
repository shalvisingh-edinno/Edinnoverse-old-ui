FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
COPY ../../prisma ./prisma
RUN npx prisma generate --schema ./prisma/schema.prisma
RUN npm run build

FROM node:20-alpine AS development
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
COPY ../../prisma ./prisma
RUN npx prisma generate --schema ./prisma/schema.prisma
CMD ["npm", "run", "dev"]

FROM node:20-alpine AS runner
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma
EXPOSE 3001
USER node
CMD ["node", "dist/main.js"]
