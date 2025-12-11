FROM node:20-alpine

WORKDIR /app

# Install build dependencies for native modules (like better-sqlite3)
RUN apk add --no-cache python3 make g++

# Copy package files first for better Docker layer caching
COPY package.json package-lock.json* ./

# Install dependencies using npm
# --legacy-peer-deps handles peer dependency conflicts
# --no-audit speeds up installation
RUN npm install --legacy-peer-deps --no-audit

# Copy application code
COPY . .

# Build the Next.js application
RUN npm run build

# For standalone mode, copy static files to standalone directory
RUN cp -r .next/static .next/standalone/.next/static || true
RUN cp -r public .next/standalone/public || true

# Expose port
EXPOSE 5173

# Start the application on port 5173
# Using standalone server (required when output: 'standalone' in next.config.mjs)
CMD ["sh", "-c", "cd .next/standalone && PORT=5173 node server.js"]
