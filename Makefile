# Makefile

# Backend
.PHONY: api worker migrate-up migrate-down test-backend

api:
	cd services/backend && go run cmd/api/main.go

worker:
	cd services/backend && go run cmd/worker/main.go

migrate-up:
	cd services/backend && go run cmd/migrate/main.go up

migrate-down:
	cd services/backend && go run cmd/migrate/main.go down

test-backend:
	cd services/backend && go test ./... -v -count=1

# Frontend
.PHONY: mobile test-mobile

mobile:
	cd apps/mobile && npx expo start

test-mobile:
	cd apps/mobile && npm test

# Infrastructure
.PHONY: db-up db-down

db-up:
	docker compose up -d postgres

db-down:
	docker compose down
