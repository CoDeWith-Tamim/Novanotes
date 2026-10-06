# ---- Stage 1: Build ----
FROM node:20-alpine AS builder

WORKDIR /app

# Copy only package files first (Docker layer caching — dependencies rebuild only when these change)
COPY package*.json ./

RUN npm install --production

# Copy the rest of the backend source
COPY . .

# ---- Stage 2: Production runtime ----
FROM node:20-alpine

WORKDIR /app

# Copy only what's needed from the builder stage
COPY --from=builder /app /app

# Create a non-root user (security best practice — don't run as root in production)
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

EXPOSE 5000

CMD ["node", "server.js"]
