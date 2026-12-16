FROM node:22-alpine
WORKDIR /app
RUN npm install -g pnpm@11.5.1
COPY package.json ./
COPY pnpm-lock.yaml ./
COPY pnpm-workspace.yaml ./
COPY apps ./apps
COPY packages ./packages
COPY services ./services
COPY prisma ./prisma
COPY tsconfig.json ./
COPY turbo.json ./
COPY tailwind.config.ts ./
ARG NEXT_PUBLIC_API_BASE_URL=https://api-uat.edinnoverse.com/api/v1
ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL
RUN pnpm install --frozen-lockfile
RUN pnpm store prune || true
RUN pnpm --filter @edinnoverse/api build
RUN pnpm --filter @edinnoverse/auth build
EXPOSE 3000
CMD ["pnpm","--filter","@edinnoverse/auth","start"]
