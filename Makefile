.PHONY: help install dev build start stop restart logs clean docker-build docker-dev docker-prod docker-down health test lint format

# Default target
help:
	@echo "Available commands:"
	@echo "  make install      - Install dependencies"
	@echo "  make dev          - Start development server"
	@echo "  make build        - Build for production"
	@echo "  make start        - Start production server"
	@echo "  make lint         - Run ESLint"
	@echo "  make format       - Format code"
	@echo "  make test         - Run tests"
	@echo ""
	@echo "Docker commands:"
	@echo "  make docker-dev   - Start development environment with Docker"
	@echo "  make docker-prod  - Start production environment with Docker"
	@echo "  make docker-build - Build Docker images"
	@echo "  make docker-down  - Stop all Docker containers"
	@echo "  make docker-logs  - View Docker logs"
	@echo "  make docker-clean - Remove all containers, volumes, and images"
	@echo "  make health       - Check application health"

# Local development
install:
	npm install

dev:
	npm run dev

build:
	npm run build

start:
	npm run start

lint:
	npm run lint

format:
	npx prettier --write .

test:
	npm test

# Docker commands
docker-dev:
	docker-compose -f docker-compose.dev.yml up

docker-prod:
	docker-compose up -d

docker-build:
	docker-compose build

docker-down:
	docker-compose down

docker-logs:
	docker-compose logs -f

docker-clean:
	docker-compose down -v
	docker system prune -f

docker-restart:
	docker-compose restart

# Health check
health:
	@echo "Checking application health..."
	@curl -s http://localhost:3000/api/health | json_pp || echo "Application is not running"

# Quick setup
setup:
	@if [ ! -f .env.local ]; then \
		echo "Creating .env.local from .env.example..."; \
		cp .env.example .env.local; \
		echo "Please edit .env.local with your actual values"; \
	else \
		echo ".env.local already exists"; \
	fi
	@echo "Installing dependencies..."
	@npm install
	@echo "Setup complete! Run 'make dev' to start development server"

