# GamePulse AI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an automated game tracker mobile app that fetches upcoming game data from RAWG API, enriches it with Gemini AI summaries and hype scores, and displays it in a dark-mode React Native app.

**Architecture:** Decoupled monorepo — Go backend (API server + cron worker) feeds a PostgreSQL database; React Native + Expo mobile app consumes the REST API. Gemini 2.0 Flash acts as an enrichment-only layer (summary + hype score), not a data structuring tool.

**Tech Stack:** Go 1.22+, Chi v5, pgx v5, golang-migrate, robfig/cron v3, googleapis/go-genai, React Native (Expo SDK 52+), Expo Router, TanStack Query v5, NativeWind v4

## Global Constraints

- Go module path: `github.com/sidiq/gamepulse-ai`
- All Go code lives under `services/backend/`
- All mobile code lives under `apps/mobile/`
- PostgreSQL 16 via Docker Compose
- RAWG API key passed via `RAWG_API_KEY` env var (query param `?key=`)
- Gemini API key via `GEMINI_API_KEY` env var
- Dark mode only — no light theme
- No authentication in v1.0
- All API responses use `{ "data": ..., "pagination": ... }` envelope
- RAWG API field mapping: `name` → `title`, `released` → `release_date`, `background_image` → `cover_image_url`, `short_screenshots` → `screenshots`

---

### Task 1: Project Scaffolding & Infrastructure

**Files:**
- Create: `docker-compose.yml`
- Create: `.env.example`
- Create: `.gitignore`
- Create: `Makefile`
- Create: `services/backend/go.mod`
- Create: `services/backend/internal/config/config.go`

**Interfaces:**
- Consumes: Nothing (first task)
- Produces: `config.Config` struct with fields `DatabaseURL string`, `RawgAPIKey string`, `RawgBaseURL string`, `GeminiAPIKey string`, `APIPort string`, `APIHost string`, `CronSchedule string`, `WorkerBatchSize int`, `WorkerMaxRetries int`. Function `config.Load() (*Config, error)`.

- [ ] **Step 1: Create `docker-compose.yml`**

```yaml
# docker-compose.yml
services:
  postgres:
    image: postgres:16-alpine
    container_name: gamepulse-db
    environment:
      POSTGRES_USER: gamepulse
      POSTGRES_PASSWORD: gamepulse
      POSTGRES_DB: gamepulse
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    restart: unless-stopped

volumes:
  pgdata:
```

- [ ] **Step 2: Create `.env.example`**

```env
# .env.example

# Database
DATABASE_URL=postgres://gamepulse:gamepulse@localhost:5432/gamepulse?sslmode=disable

# RAWG API
RAWG_API_KEY=your_rawg_api_key_here
RAWG_BASE_URL=https://api.rawg.io/api

# Gemini AI
GEMINI_API_KEY=your_gemini_api_key_here

# Server
API_PORT=8080
API_HOST=0.0.0.0

# Worker
CRON_SCHEDULE=0 2 * * *
WORKER_BATCH_SIZE=50
WORKER_MAX_RETRIES=3
```

- [ ] **Step 3: Create `.gitignore`**

```gitignore
# .gitignore

# Environment
.env
.env.local

# Go
services/backend/tmp/

# Node
apps/mobile/node_modules/
apps/mobile/.expo/
apps/mobile/dist/

# IDE
.idea/
.vscode/
*.swp

# OS
.DS_Store
Thumbs.db

# Build
*.exe
*.dll
*.so
*.dylib
```

- [ ] **Step 4: Create `Makefile`**

```makefile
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
```

- [ ] **Step 5: Initialize Go module**

Run:
```bash
cd services/backend && go mod init github.com/sidiq/gamepulse-ai/services/backend
```
Expected: `go.mod` created with module path

- [ ] **Step 6: Install Go dependencies**

Run:
```bash
cd services/backend && go get github.com/joho/godotenv
```
Expected: `go.sum` created, godotenv added to `go.mod`

- [ ] **Step 7: Create `services/backend/internal/config/config.go`**

```go
package config

import (
	"fmt"
	"os"
	"strconv"

	"github.com/joho/godotenv"
)

type Config struct {
	DatabaseURL      string
	RawgAPIKey       string
	RawgBaseURL      string
	GeminiAPIKey     string
	APIPort          string
	APIHost          string
	CronSchedule     string
	WorkerBatchSize  int
	WorkerMaxRetries int
}

func Load() (*Config, error) {
	// Load .env file if it exists (ignore error if not found)
	_ = godotenv.Load("../../.env")

	batchSize, err := strconv.Atoi(getEnvOrDefault("WORKER_BATCH_SIZE", "50"))
	if err != nil {
		return nil, fmt.Errorf("invalid WORKER_BATCH_SIZE: %w", err)
	}

	maxRetries, err := strconv.Atoi(getEnvOrDefault("WORKER_MAX_RETRIES", "3"))
	if err != nil {
		return nil, fmt.Errorf("invalid WORKER_MAX_RETRIES: %w", err)
	}

	cfg := &Config{
		DatabaseURL:      mustGetEnv("DATABASE_URL"),
		RawgAPIKey:       mustGetEnv("RAWG_API_KEY"),
		RawgBaseURL:      getEnvOrDefault("RAWG_BASE_URL", "https://api.rawg.io/api"),
		GeminiAPIKey:     mustGetEnv("GEMINI_API_KEY"),
		APIPort:          getEnvOrDefault("API_PORT", "8080"),
		APIHost:          getEnvOrDefault("API_HOST", "0.0.0.0"),
		CronSchedule:     getEnvOrDefault("CRON_SCHEDULE", "0 2 * * *"),
		WorkerBatchSize:  batchSize,
		WorkerMaxRetries: maxRetries,
	}

	return cfg, nil
}

func mustGetEnv(key string) string {
	val := os.Getenv(key)
	if val == "" {
		panic(fmt.Sprintf("required environment variable %s is not set", key))
	}
	return val
}

func getEnvOrDefault(key, defaultVal string) string {
	val := os.Getenv(key)
	if val == "" {
		return defaultVal
	}
	return val
}
```

- [ ] **Step 8: Write config test**

Create `services/backend/internal/config/config_test.go`:

```go
package config

import (
	"os"
	"testing"
)

func TestLoad_WithAllEnvVars(t *testing.T) {
	os.Setenv("DATABASE_URL", "postgres://test:test@localhost:5432/test")
	os.Setenv("RAWG_API_KEY", "test-rawg-key")
	os.Setenv("GEMINI_API_KEY", "test-gemini-key")
	defer func() {
		os.Unsetenv("DATABASE_URL")
		os.Unsetenv("RAWG_API_KEY")
		os.Unsetenv("GEMINI_API_KEY")
	}()

	cfg, err := Load()
	if err != nil {
		t.Fatalf("Load() returned error: %v", err)
	}

	if cfg.DatabaseURL != "postgres://test:test@localhost:5432/test" {
		t.Errorf("DatabaseURL = %q, want %q", cfg.DatabaseURL, "postgres://test:test@localhost:5432/test")
	}
	if cfg.RawgAPIKey != "test-rawg-key" {
		t.Errorf("RawgAPIKey = %q, want %q", cfg.RawgAPIKey, "test-rawg-key")
	}
	if cfg.APIPort != "8080" {
		t.Errorf("APIPort = %q, want %q", cfg.APIPort, "8080")
	}
	if cfg.WorkerBatchSize != 50 {
		t.Errorf("WorkerBatchSize = %d, want %d", cfg.WorkerBatchSize, 50)
	}
}

func TestGetEnvOrDefault(t *testing.T) {
	result := getEnvOrDefault("NONEXISTENT_VAR_12345", "fallback")
	if result != "fallback" {
		t.Errorf("getEnvOrDefault() = %q, want %q", result, "fallback")
	}
}
```

- [ ] **Step 9: Run test to verify it passes**

Run: `cd services/backend && go test ./internal/config/ -v`
Expected: PASS

- [ ] **Step 10: Start PostgreSQL and verify connection**

Run:
```bash
docker compose up -d postgres && sleep 3 && docker compose exec postgres pg_isready
```
Expected: `localhost:5432 - accepting connections`

- [ ] **Step 11: Commit**

```bash
git init
git add -A
git commit -m "feat: project scaffolding with Docker, config, and Makefile"
```

---

### Task 2: Database Layer — Models, Migrations, and Repository

**Files:**
- Create: `services/backend/internal/model/game.go`
- Create: `services/backend/internal/model/pagination.go`
- Create: `services/backend/internal/database/postgres.go`
- Create: `services/backend/internal/database/migrations/001_create_games.up.sql`
- Create: `services/backend/internal/database/migrations/001_create_games.down.sql`
- Create: `services/backend/internal/repository/game_repo.go`
- Create: `services/backend/cmd/migrate/main.go`

**Interfaces:**
- Consumes: `config.Config` from Task 1 (fields: `DatabaseURL`)
- Produces:
  - `model.Game` struct with JSON tags for API response
  - `model.PaginationRequest` struct: `Page int`, `Limit int`, `Platform string`, `Genre string`
  - `model.PaginationResponse` struct: `Page int`, `Limit int`, `Total int`, `TotalPages int`
  - `database.NewPool(ctx, databaseURL) (*pgxpool.Pool, error)`
  - `repository.GameRepo` with methods: `UpsertGame(ctx, game) error`, `GetGames(ctx, req) ([]Game, PaginationResponse, error)`, `GetGameByID(ctx, id) (*Game, error)`, `GetUpcomingGames(ctx, req) ([]Game, PaginationResponse, error)`, `GetDistinctPlatforms(ctx) ([]string, error)`, `GetDistinctGenres(ctx) ([]string, error)`

- [ ] **Step 1: Create `services/backend/internal/model/game.go`**

```go
package model

import (
	"encoding/json"
	"time"
)

type Game struct {
	ID            int             `json:"id"`
	RawgID        int             `json:"rawg_id"`
	Title         string          `json:"title"`
	Slug          string          `json:"slug"`
	ReleaseDate   *string         `json:"release_date"`
	Platforms     json.RawMessage `json:"platforms"`
	Genres        json.RawMessage `json:"genres"`
	CoverImageURL *string         `json:"cover_image_url"`
	Screenshots   json.RawMessage `json:"screenshots,omitempty"`
	Description   *string         `json:"description,omitempty"`
	AISummary     *string         `json:"ai_summary"`
	HypeScore     *int            `json:"hype_score"`
	SourceURLs    json.RawMessage `json:"source_urls,omitempty"`
	RawgRating    *float64        `json:"rawg_rating"`
	CreatedAt     time.Time       `json:"created_at"`
	UpdatedAt     time.Time       `json:"updated_at"`
}
```

- [ ] **Step 2: Create `services/backend/internal/model/pagination.go`**

```go
package model

type PaginationRequest struct {
	Page     int    `json:"page"`
	Limit    int    `json:"limit"`
	Platform string `json:"platform,omitempty"`
	Genre    string `json:"genre,omitempty"`
	Search   string `json:"search,omitempty"`
}

type PaginationResponse struct {
	Page       int `json:"page"`
	Limit      int `json:"limit"`
	Total      int `json:"total"`
	TotalPages int `json:"total_pages"`
}

func (p *PaginationRequest) Normalize() {
	if p.Page < 1 {
		p.Page = 1
	}
	if p.Limit < 1 || p.Limit > 100 {
		p.Limit = 20
	}
}

func (p *PaginationRequest) Offset() int {
	return (p.Page - 1) * p.Limit
}
```

- [ ] **Step 3: Create migration files**

Create `services/backend/internal/database/migrations/001_create_games.up.sql`:

```sql
CREATE TABLE IF NOT EXISTS games (
    id              SERIAL PRIMARY KEY,
    rawg_id         INTEGER UNIQUE NOT NULL,
    title           VARCHAR(500) NOT NULL,
    slug            VARCHAR(500) UNIQUE NOT NULL,
    release_date    DATE,
    platforms       JSONB DEFAULT '[]',
    genres          JSONB DEFAULT '[]',
    cover_image_url TEXT,
    screenshots     JSONB DEFAULT '[]',
    description     TEXT,
    ai_summary      TEXT,
    hype_score      SMALLINT CHECK (hype_score >= 0 AND hype_score <= 100),
    source_urls     JSONB DEFAULT '[]',
    rawg_rating     DECIMAL(3,2),
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_games_release_date ON games(release_date DESC);
CREATE INDEX idx_games_upcoming ON games(release_date ASC) WHERE release_date >= CURRENT_DATE;
CREATE INDEX idx_games_platforms ON games USING GIN(platforms);
CREATE INDEX idx_games_genres ON games USING GIN(genres);
```

Create `services/backend/internal/database/migrations/001_create_games.down.sql`:

```sql
DROP TABLE IF EXISTS games;
```

- [ ] **Step 4: Install database dependencies**

Run:
```bash
cd services/backend && go get github.com/jackc/pgx/v5/pgxpool github.com/golang-migrate/migrate/v4 github.com/golang-migrate/migrate/v4/database/postgres github.com/golang-migrate/migrate/v4/source/file
```

- [ ] **Step 5: Create `services/backend/internal/database/postgres.go`**

```go
package database

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"
)

func NewPool(ctx context.Context, databaseURL string) (*pgxpool.Pool, error) {
	config, err := pgxpool.ParseConfig(databaseURL)
	if err != nil {
		return nil, fmt.Errorf("failed to parse database URL: %w", err)
	}

	config.MaxConns = 10

	pool, err := pgxpool.NewWithConfig(ctx, config)
	if err != nil {
		return nil, fmt.Errorf("failed to create connection pool: %w", err)
	}

	if err := pool.Ping(ctx); err != nil {
		pool.Close()
		return nil, fmt.Errorf("failed to ping database: %w", err)
	}

	return pool, nil
}
```

- [ ] **Step 6: Create `services/backend/cmd/migrate/main.go`**

```go
package main

import (
	"fmt"
	"log"
	"os"

	"github.com/golang-migrate/migrate/v4"
	_ "github.com/golang-migrate/migrate/v4/database/postgres"
	_ "github.com/golang-migrate/migrate/v4/source/file"
	"github.com/joho/godotenv"
)

func main() {
	_ = godotenv.Load("../../.env")

	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		log.Fatal("DATABASE_URL is not set")
	}

	m, err := migrate.New(
		"file://internal/database/migrations",
		dbURL,
	)
	if err != nil {
		log.Fatalf("failed to create migrate instance: %v", err)
	}
	defer m.Close()

	cmd := "up"
	if len(os.Args) > 1 {
		cmd = os.Args[1]
	}

	switch cmd {
	case "up":
		if err := m.Up(); err != nil && err != migrate.ErrNoChange {
			log.Fatalf("migration up failed: %v", err)
		}
		fmt.Println("Migrations applied successfully")
	case "down":
		if err := m.Down(); err != nil && err != migrate.ErrNoChange {
			log.Fatalf("migration down failed: %v", err)
		}
		fmt.Println("Migrations rolled back successfully")
	default:
		log.Fatalf("unknown command: %s (use 'up' or 'down')", cmd)
	}
}
```

- [ ] **Step 7: Create `services/backend/internal/repository/game_repo.go`**

> Full repository code with UpsertGame, GetGames, GetGameByID, GetUpcomingGames, GetDistinctPlatforms, GetDistinctGenres — using pgxpool, JSONB filtering via `@>` operator, pagination with count/offset, and ordered queries. See plan source for complete code (~200 lines).

- [ ] **Step 8: Run migrations against local PostgreSQL**

Run:
```bash
cp .env.example .env
cd services/backend && go run cmd/migrate/main.go up
```
Expected: "Migrations applied successfully"

- [ ] **Step 9: Verify table exists**

Run: `docker compose exec postgres psql -U gamepulse -d gamepulse -c "\dt games"`
Expected: Table `games` listed

- [ ] **Step 10: Compile check**

Run: `cd services/backend && go build ./...`
Expected: No errors

- [ ] **Step 11: Commit**

```bash
git add -A
git commit -m "feat: database layer with models, migrations, and repository"
```

---

### Task 3: RAWG API Client

**Files:**
- Create: `services/backend/internal/rawg/types.go`
- Create: `services/backend/internal/rawg/client.go`
- Test: `services/backend/internal/rawg/client_test.go`

**Interfaces:**
- Consumes: `config.Config` fields: `RawgAPIKey`, `RawgBaseURL`
- Produces:
  - `rawg.Client` with methods `FetchUpcomingGames(ctx, page, pageSize) (*GamesResponse, error)` and `FetchGameDetail(ctx, gameID) (*RawgGame, error)`
  - `rawg.ToModel(rawgGame) model.Game` converter
  - `rawg.RawgGame` struct with RAWG field names: `ID`, `Name`, `Slug`, `Released`, `BackgroundImage`, `Rating`, `Platforms []PlatformWrapper`, `Genres []Genre`, `ShortScreenshots []Screenshot`, `Description`

- [ ] **Step 1: Create `services/backend/internal/rawg/types.go`**

> RAWG response types + `ToModel()` converter that maps RAWG fields to internal `model.Game`. Handles nullable fields (Released, BackgroundImage, Rating, Description) with pointer types. Extracts platform names from nested `PlatformWrapper.Platform.Name` structure.

- [ ] **Step 2: Create `services/backend/internal/rawg/client.go`**

> HTTP client with `FetchUpcomingGames(ctx, page, pageSize)` using URL: `{baseURL}/games?key={key}&dates={today},{futureDate}&ordering=released&page={p}&page_size={ps}` and `FetchGameDetail(ctx, gameID)` using URL: `{baseURL}/games/{id}?key={key}`. Both methods use `http.NewRequestWithContext`, 30s timeout, and JSON decoding.

- [ ] **Step 3: Write unit test for `ToModel` converter**

```go
package rawg

import (
	"encoding/json"
	"testing"
)

func TestToModel(t *testing.T) {
	rg := RawgGame{
		ID: 12345, Name: "Test Game", Slug: "test-game",
		Released: "2026-12-15", BackgroundImage: "https://example.com/image.jpg",
		Rating: 4.5,
		Platforms: []PlatformWrapper{
			{Platform: Platform{ID: 4, Name: "PC", Slug: "pc"}},
			{Platform: Platform{ID: 187, Name: "PlayStation 5", Slug: "playstation5"}},
		},
		Genres: []Genre{{ID: 4, Name: "Action", Slug: "action"}},
	}

	game := ToModel(rg)

	if game.RawgID != 12345 { t.Errorf("RawgID = %d, want 12345", game.RawgID) }
	if game.Title != "Test Game" { t.Errorf("Title = %q, want %q", game.Title, "Test Game") }

	var platforms []string
	json.Unmarshal(game.Platforms, &platforms)
	if len(platforms) != 2 || platforms[0] != "PC" { t.Errorf("Platforms = %v", platforms) }
}

func TestToModel_EmptyFields(t *testing.T) {
	rg := RawgGame{ID: 99999, Name: "Minimal", Slug: "minimal"}
	game := ToModel(rg)
	if game.ReleaseDate != nil { t.Error("ReleaseDate should be nil") }
	if game.CoverImageURL != nil { t.Error("CoverImageURL should be nil") }
}
```

- [ ] **Step 4: Run test**

Run: `cd services/backend && go test ./internal/rawg/ -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: RAWG API client with game fetching and model conversion"
```

---

### Task 4: Gemini AI Enrichment Service

**Files:**
- Create: `services/backend/internal/ai/prompt.go`
- Create: `services/backend/internal/ai/gemini.go`
- Test: `services/backend/internal/ai/gemini_test.go`

**Interfaces:**
- Consumes: `config.Config` field: `GeminiAPIKey`
- Produces:
  - `ai.EnrichmentResult` struct: `AISummary string`, `HypeScore int`
  - `ai.Client` with method `EnrichGame(ctx, gameTitle, gameDescription) (*EnrichmentResult, error)`

- [ ] **Step 1: Create `services/backend/internal/ai/prompt.go`**

> System prompt instructing Gemini to act as a gaming journalist, producing `ai_summary` (2-3 sentences, objective) and `hype_score` (1-100 with defined bands). `buildUserPrompt()` function formats title + description.

- [ ] **Step 2: Install Gemini Go SDK**

Run: `cd services/backend && go get google.golang.org/genai`

- [ ] **Step 3: Create `services/backend/internal/ai/gemini.go`**

> Uses `google.golang.org/genai` SDK. Creates client with `genai.BackendGeminiAPI`. `EnrichGame()` method sends text to `gemini-2.0-flash` with structured JSON output via `ResponseSchema` (TypeObject with `ai_summary: TypeString` + `hype_score: TypeInteger` with min/max). Parses response with `json.Unmarshal`, clamps score to 1-100.

- [ ] **Step 4: Write test for prompt builder**

```go
func TestBuildUserPrompt(t *testing.T) {
	prompt := buildUserPrompt("Elden Ring 2", "An epic action RPG sequel.")
	if !strings.Contains(prompt, "Elden Ring 2") { t.Error("missing title") }
	if !strings.Contains(prompt, "An epic action RPG sequel.") { t.Error("missing description") }
}

func TestBuildUserPrompt_EmptyDescription(t *testing.T) {
	prompt := buildUserPrompt("Unknown Game", "")
	if !strings.Contains(prompt, "No description available.") { t.Error("missing fallback") }
}
```

- [ ] **Step 5: Run test**

Run: `cd services/backend && go test ./internal/ai/ -v`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: Gemini AI enrichment client with structured JSON output"
```

---

### Task 5: Worker Pipeline & Cron Scheduler

**Files:**
- Create: `services/backend/internal/worker/pipeline.go`
- Create: `services/backend/internal/worker/scheduler.go`
- Create: `services/backend/cmd/worker/main.go`

**Interfaces:**
- Consumes: `rawg.Client`, `ai.Client`, `repository.GameRepo` from Tasks 2-4. `config.Config` fields: `CronSchedule`, `WorkerBatchSize`, `WorkerMaxRetries`.
- Produces:
  - `worker.Pipeline` with method `Run(ctx) error`
  - `worker.Scheduler` with methods `Start(ctx)` and `Stop()`

- [ ] **Step 1: Create `services/backend/internal/worker/pipeline.go`**

> Pipeline.Run() orchestrates: fetch RAWG pages → for each game, fetch detail → AI enrich → upsert to DB. Includes `fetchWithRetry()` with exponential backoff (attempt² seconds), 500ms rate limiting between pages, structured logging. Continues on individual game errors, breaks on page-level errors.

- [ ] **Step 2: Create `services/backend/internal/worker/scheduler.go`**

> Uses `robfig/cron/v3` with seconds mode. Prepends "0 " to 5-field cron to convert to 6-field. Runs pipeline immediately on startup, then on schedule. Listens for `ctx.Done()` for graceful shutdown.

- [ ] **Step 3: Install cron dependency**

Run: `cd services/backend && go get github.com/robfig/cron/v3`

- [ ] **Step 4: Create `services/backend/cmd/worker/main.go`**

> Entry point: loads config → connects to DB pool → creates RAWG client, AI client, game repo → creates pipeline → creates scheduler → starts scheduler with signal-aware context (SIGINT/SIGTERM).

- [ ] **Step 5: Compile check**

Run: `cd services/backend && go build ./...`
Expected: No errors

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: worker pipeline with RAWG ingestion, AI enrichment, and cron scheduling"
```

---

### Task 6: REST API Server with Chi Router

**Files:**
- Create: `services/backend/internal/handler/game_handler.go`
- Create: `services/backend/internal/handler/health_handler.go`
- Create: `services/backend/cmd/api/main.go`
- Test: `services/backend/internal/handler/game_handler_test.go`

**Interfaces:**
- Consumes: `repository.GameRepo` from Task 2. `config.Config` fields: `APIPort`, `APIHost`.
- Produces:
  - `handler.GameHandler` with methods: `ListGames(w, r)`, `GetGame(w, r)`, `ListUpcoming(w, r)`, `ListPlatforms(w, r)`, `ListGenres(w, r)`
  - `handler.HealthHandler` with method `Health(w, r)`

- [ ] **Step 1: Install Chi dependencies**

Run: `cd services/backend && go get github.com/go-chi/chi/v5 github.com/go-chi/cors`

- [ ] **Step 2: Create `services/backend/internal/handler/health_handler.go`**

> Returns JSON `{"status": "ok", "uptime": "..."}` with `time.Since(startTime)`.

- [ ] **Step 3: Create `services/backend/internal/handler/game_handler.go`**

> Five handlers using `chi.URLParam(r, "id")` for path params, `r.URL.Query().Get()` for query params. `parsePaginationRequest()` helper parses page/limit/platform/genre/search. `writeJSON()` and `writeError()` helpers for consistent response format.

Routes:
- `GET /api/games` → `ListGames` (paginated, filterable)
- `GET /api/games/upcoming` → `ListUpcoming` (future dates only)
- `GET /api/games/{id}` → `GetGame` (single game detail)
- `GET /api/platforms` → `ListPlatforms` (distinct platform names)
- `GET /api/genres` → `ListGenres` (distinct genre names)

- [ ] **Step 4: Create `services/backend/cmd/api/main.go`**

> Chi router with middleware stack: RequestID → RealIP → Logger → Recoverer → Timeout(30s) → CORS(AllowAll GET). Graceful shutdown via `signal.NotifyContext` + `srv.Shutdown()`.

- [ ] **Step 5: Write handler unit test**

```go
func TestParsePaginationRequest_WithParams(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/games?page=2&limit=10&platform=PC&genre=RPG", nil)
	p := parsePaginationRequest(req)
	if p.Page != 2 { t.Errorf("Page = %d, want 2", p.Page) }
	if p.Platform != "PC" { t.Errorf("Platform = %q, want PC", p.Platform) }
}

func TestHealthHandler(t *testing.T) {
	h := NewHealthHandler()
	w := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodGet, "/api/health", nil)
	h.Health(w, req)
	if w.Code != 200 { t.Errorf("status = %d, want 200", w.Code) }
}
```

- [ ] **Step 6: Run test**

Run: `cd services/backend && go test ./internal/handler/ -v`
Expected: PASS

- [ ] **Step 7: Run all backend tests**

Run: `cd services/backend && go test ./... -v -count=1`
Expected: All PASS

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: REST API server with Chi router, game endpoints, and CORS"
```

---

### Task 7: Mobile App Scaffolding (Expo + TanStack Query)

**Files:**
- Create: `apps/mobile/` (via Expo CLI)
- Create: `apps/mobile/src/theme/colors.ts`
- Create: `apps/mobile/src/theme/typography.ts`
- Create: `apps/mobile/src/theme/spacing.ts`
- Create: `apps/mobile/src/types/game.ts`
- Create: `apps/mobile/src/types/api.ts`
- Create: `apps/mobile/src/lib/api.ts`
- Create: `apps/mobile/src/lib/queryClient.ts`
- Create: `apps/mobile/src/lib/constants.ts`
- Modify: `apps/mobile/app/_layout.tsx`

**Interfaces:**
- Consumes: Nothing (frontend start)
- Produces:
  - `Game` TypeScript interface matching API response
  - `ApiResponse<T>` and `PaginationMeta` TypeScript interfaces
  - `apiClient.get<T>(path, params)` configured fetch wrapper
  - `queryClient` TanStack Query client with 5min staleTime, 30min gcTime
  - Root `_layout.tsx` with QueryClientProvider + dark theme Stack

- [ ] **Step 1: Check Expo create-app help**

Run: `npx -y create-expo-app@latest --help`

- [ ] **Step 2: Create Expo app**

Run: `cd apps && npx -y create-expo-app@latest mobile --template blank-typescript`

- [ ] **Step 3: Install dependencies**

Run:
```bash
cd apps/mobile && npx expo install expo-router react-native-safe-area-context react-native-screens expo-linking expo-constants expo-status-bar react-native-reanimated @expo/vector-icons && npm install @tanstack/react-query nativewind tailwindcss
```

- [ ] **Steps 4-12: Create theme tokens, types, lib files, and root layout**

> Create dark-mode color palette (navy bg, indigo accent, hype score color bands), typography scale, spacing scale, Game/ApiResponse types, fetch wrapper, QueryClient config, and root `_layout.tsx` with QueryClientProvider + StatusBar light.

- [ ] **Step 13: Verify Expo project starts**

Run: `cd apps/mobile && npx expo start --no-dev-client`
Expected: Metro bundler starts

- [ ] **Step 14: Commit**

```bash
git add -A
git commit -m "feat: mobile app scaffolding with Expo Router, theme, types, and query client"
```

---

### Task 8: Mobile Data Hooks (TanStack Query)

**Files:**
- Create: `apps/mobile/src/hooks/useGames.ts`
- Create: `apps/mobile/src/hooks/useGameDetail.ts`
- Create: `apps/mobile/src/hooks/useUpcomingGames.ts`
- Create: `apps/mobile/src/hooks/usePlatforms.ts`
- Create: `apps/mobile/src/hooks/useGenres.ts`
- Create: `apps/mobile/src/hooks/useNetworkStatus.ts`
- Create: `apps/mobile/src/lib/formatDate.ts`

**Interfaces:**
- Consumes: `apiClient.get()` from Task 7. Types from Task 7.
- Produces:
  - `useGames({platform?, genre?, search?})` → `useInfiniteQuery` with page-based pagination
  - `useGameDetail(id)` → `useQuery` for single game
  - `useUpcomingGames({platform?, genre?})` → `useInfiniteQuery` for future-dated games
  - `usePlatforms()` / `useGenres()` → `useQuery` with 30min staleTime
  - `useNetworkStatus()` → `{ isOnline: boolean }` via `@react-native-community/netinfo`
  - `formatRelativeDate()`, `formatReleaseDate()`, `getCountdown()` date utilities

- [ ] **Steps 1-8: Create all hooks and date utilities**

> Each hook uses `apiClient.get()` and maps to the corresponding API endpoint. `useInfiniteQuery` hooks extract `getNextPageParam` from `pagination.page < pagination.total_pages`. `useNetworkStatus` uses NetInfo addEventListener.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: TanStack Query hooks for games, platforms, genres, and network status"
```

---

### Task 9: Mobile UI Components

**Files:**
- Create: `apps/mobile/src/components/HypeScoreBadge.tsx`
- Create: `apps/mobile/src/components/CountdownTimer.tsx`
- Create: `apps/mobile/src/components/GameCard.tsx`
- Create: `apps/mobile/src/components/FilterChips.tsx`
- Create: `apps/mobile/src/components/SearchBar.tsx`
- Create: `apps/mobile/src/components/OfflineBanner.tsx`
- Create: `apps/mobile/src/components/ScreenshotGallery.tsx`

**Interfaces:**
- Consumes: All types and theme tokens from Task 7. Date utilities from Task 8.
- Produces: 7 React Native components composable into screens.

- [ ] **Steps 1-7: Create all UI components**

> - `HypeScoreBadge`: Colored badge with 🔥 icon, color determined by `getHypeColor(score)` (5 bands)
> - `CountdownTimer`: Live DD:HH:MM:SS with 1s interval, shows "🎮 Available Now" when expired
> - `GameCard`: Pressable card → navigates to `/game/[id]`. Shows cover image, title, hype badge, countdown, AI summary (2 lines), platform tags, genre tags
> - `FilterChips`: Horizontal ScrollView of toggle chips with "All" option
> - `SearchBar`: TextInput with search icon, dark styled
> - `OfflineBanner`: Yellow warning bar "You are offline — showing cached data"
> - `ScreenshotGallery`: Horizontal snap-scroll gallery with 75% width images

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: mobile UI components — GameCard, Countdown, Filters, Search, Gallery"
```

---

### Task 10: Mobile Screens (Timeline, Game Detail)

**Files:**
- Modify: `apps/mobile/app/index.tsx`
- Create: `apps/mobile/app/game/[id].tsx`

**Interfaces:**
- Consumes: All hooks from Task 8. All components from Task 9.
- Produces: Complete working screens.

- [ ] **Step 1: Create Timeline Dashboard `apps/mobile/app/index.tsx`**

> FlatList with infinite scroll (`onEndReached` → `fetchNextPage`), pull-to-refresh, offline banner, search bar + filter chips in `ListHeaderComponent`. Uses `useUpcomingGames` with selected platform/genre filters. Client-side search filtering on title.

- [ ] **Step 2: Create Game Detail `apps/mobile/app/game/[id].tsx`**

> ScrollView with: cover image (250px height), title + hype badge row, release date, countdown timer (if upcoming), AI summary card (indigo left border), platform tags, genre tags, screenshot gallery, RAWG rating. Uses `useLocalSearchParams<{ id: string }>()`.

- [ ] **Step 3: Verify compilation**

Run: `cd apps/mobile && npx expo start --no-dev-client`
Expected: Metro starts, no errors

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: mobile screens — Timeline Dashboard with infinite scroll, Game Detail with AI summary"
```

---

## Verification Plan

### Automated Tests

```bash
# Backend unit tests
cd services/backend && go test ./... -v -count=1

# Frontend type check
cd apps/mobile && npx tsc --noEmit
```

### Manual Verification

1. **Start infrastructure:** `make db-up`
2. **Run migration:** `make migrate-up`
3. **Fill `.env` with real RAWG and Gemini API keys**
4. **Run worker once:** `make worker` — observe logs showing games fetched, enriched, upserted
5. **Run API server:** `make api`
6. **Test API endpoints:**
   - `curl http://localhost:8080/api/health`
   - `curl http://localhost:8080/api/games?page=1&limit=5`
   - `curl http://localhost:8080/api/games/upcoming`
   - `curl http://localhost:8080/api/platforms`
   - `curl http://localhost:8080/api/genres`
   - `curl http://localhost:8080/api/games/1`
7. **Start mobile app:** `make mobile` — open on Android/iOS emulator
8. **Verify:** Timeline loads with cover images + hype badges, countdown timers tick, filters work, tap → detail screen with AI summary
