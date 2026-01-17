# Docker Setup Guide

This guide explains how to run the DesignDiff AI application using Docker.

## Prerequisites

- Docker (version 20.10 or later)
- Docker Compose (version 2.0 or later)

## Quick Start

### Development Mode

```bash
# 1. Copy environment variables
cp .env.example .env.local

# 2. Edit .env.local with your actual values
nano .env.local  # or use your preferred editor

# 3. Start the development environment
docker-compose -f docker-compose.dev.yml up
```

The application will be available at `http://localhost:3000` with hot reload enabled.

### Production Mode

```bash
# 1. Set up environment variables
cp .env.example .env.local

# 2. Build and start the production containers
docker-compose up -d --build

# 3. Check container status
docker-compose ps

# 4. View logs
docker-compose logs -f app
```

## Docker Commands

### Building the Image

```bash
# Build production image
docker build -t designdiff-ai:latest .

# Build development image
docker build -f Dockerfile.dev -t designdiff-ai:dev .
```

### Running Containers

```bash
# Start all services
docker-compose up -d

# Start specific service
docker-compose up -d app

# Stop all services
docker-compose down

# Stop and remove volumes
docker-compose down -v
```

### Viewing Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f app

# Last 100 lines
docker-compose logs --tail=100 app
```

### Managing Containers

```bash
# List running containers
docker-compose ps

# Execute command in container
docker-compose exec app sh

# Restart service
docker-compose restart app

# Rebuild specific service
docker-compose up -d --build app
```

## Services

### Application (app)
- **Port**: 3000
- **Description**: Next.js application
- **Health Check**: `http://localhost:3000/api/health`

### Redis
- **Port**: 6379
- **Description**: Caching layer
- **Usage**: Session storage, caching

### PostgreSQL (Optional)
- **Port**: 5432
- **Description**: Database (uncomment in docker-compose.yml to enable)

## Environment Variables

Key environment variables required for Docker:

### Build-time variables (for NEXT_PUBLIC_*)
```bash
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_ENABLE_ANALYTICS=false
NEXT_PUBLIC_ENABLE_DEBUG=true
```

### Runtime variables
```bash
FIGMA_API_TOKEN=your_token
AI_API_KEY=your_key
DATABASE_URL=postgresql://...
REDIS_URL=redis://redis:6379
```

## Production Deployment

### Best Practices

1. **Use Docker secrets for sensitive data**
```bash
echo "your_secret" | docker secret create api_key -
```

2. **Set resource limits**
```yaml
services:
  app:
    deploy:
      resources:
        limits:
          cpus: '2'
          memory: 2G
```

3. **Enable health checks**
The application includes a health check endpoint at `/api/health`

4. **Use multi-stage builds**
The Dockerfile uses multi-stage builds to minimize image size

5. **Run as non-root user**
The application runs as user `nextjs` (UID 1001)

## Troubleshooting

### Container won't start
```bash
# Check logs
docker-compose logs app

# Inspect container
docker-compose exec app sh
```

### Port already in use
```bash
# Change port in docker-compose.yml
ports:
  - "3001:3000"  # Use 3001 instead of 3000
```

### Build cache issues
```bash
# Clean build without cache
docker-compose build --no-cache
```

### Permission issues
```bash
# Fix file permissions
sudo chown -R $USER:$USER .
```

## Image Optimization

The production Docker image is optimized with:
- Multi-stage builds
- Alpine Linux base (smaller size)
- Only production dependencies
- Standalone Next.js output
- Non-root user execution

Expected image size: ~200-300MB

## Health Monitoring

The application exposes a health check endpoint:

```bash
curl http://localhost:3000/api/health
```

Response:
```json
{
  "status": "healthy",
  "timestamp": "2026-01-17T...",
  "uptime": 123.45,
  "environment": "production"
}
```

## Cleaning Up

```bash
# Remove all containers and volumes
docker-compose down -v

# Remove images
docker rmi designdiff-ai:latest

# Prune unused Docker resources
docker system prune -a
```

