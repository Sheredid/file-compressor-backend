FROM node:18-alpine

# Set npm registry mirror and install pnpm
RUN npm config set registry https://registry.npmmirror.com/ \
    && npm install -g pnpm@9.12.2

WORKDIR /app

# Install system dependencies (Ghostscript for PDF compression)
RUN apk add --no-cache ghostscript

# Copy dependency files
COPY package.json pnpm-lock.yaml ./

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy application code
COPY . .

# Build application
RUN pnpm run build

# Create temp directory for Ghostscript processing
RUN mkdir -p temp

EXPOSE 8000

CMD ["pnpm", "run", "start:prod"]