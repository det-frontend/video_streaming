FROM node:20-alpine

# Install ffmpeg
RUN apk add --no-cache ffmpeg

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./
COPY apps/mock-odoo/package*.json ./apps/mock-odoo/

# Install dependencies
RUN npm ci --only=production
RUN cd apps/mock-odoo && npm ci --only=production

# Copy application code
COPY . .

# Build the application
RUN npm run build

# Create directories for HLS temp files
RUN mkdir -p /tmp/hls && chmod 755 /tmp/hls

# Expose ports
EXPOSE 3000 4001

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3000/api/health || exit 1

# Start command
CMD ["npm", "start"]