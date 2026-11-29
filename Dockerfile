# Stage 1: Build SkillSpeak
FROM oven/bun:1 AS builder

WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY . .
RUN bun run build

# Stage 2: Run the Cloudflare Worker locally
FROM node:22-bookworm-slim AS runner

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && update-ca-certificates && rm -rf /var/lib/apt/lists/*

RUN npm install --global wrangler@4

COPY --from=builder /app/.output ./.output

EXPOSE 8787

CMD ["wrangler", "dev", "--config", "/app/.output/server/wrangler.json", "--ip", "0.0.0.0", "--port", "8787"]
