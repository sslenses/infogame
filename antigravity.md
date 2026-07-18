# GamePulse AI — Project Structure

> Dokumen ini mendefinisikan struktur direktori proyek dan tanggung jawab setiap
> modul. Gunakan sebagai referensi saat development dan onboarding.

## Monorepo Overview

```
gamepulse-ai/
├── apps/
│   └── mobile/                          # React Native + Expo (Android & iOS)
│
├── services/
│   └── backend/                         # Go Backend (API Server + Worker)
│
├── docker-compose.yml                   # PostgreSQL + pgAdmin untuk local dev
├── .env.example                         # Template environment variables
├── .gitignore
├── Makefile                             # Shortcut commands (run, migrate, test)
└── README.md
```

---

## Frontend: React Native + Expo

```
apps/mobile/
├── app/                                 # 📱 Expo Router — file-based routing
│   ├── _layout.tsx                      #    Root layout (providers, theme, fonts)
│   ├── index.tsx                        #    Timeline Dashboard (home screen)
│   ├── game/
│   │   └── [id].tsx                     #    Game Detail Screen (dynamic route)
│   └── settings.tsx                     #    Settings Screen
│
├── src/
│   ├── components/                      # 🧩 Reusable UI Components
│   │   ├── GameCard.tsx                 #    Card dengan cover image + hype badge
│   │   ├── CountdownTimer.tsx           #    Countdown hari:jam:menit:detik
│   │   ├── FilterChips.tsx              #    Platform & genre filter chips
│   │   ├── HypeScoreBadge.tsx           #    Visual badge warna berdasarkan skor
│   │   ├── SearchBar.tsx                #    Input pencarian judul game
│   │   ├── OfflineBanner.tsx            #    Banner "Anda sedang offline"
│   │   └── ScreenshotGallery.tsx        #    Horizontal scroll gallery screenshots
│   │
│   ├── hooks/                           # 🪝 Custom Hooks
│   │   ├── useGames.ts                  #    TanStack Query — fetch & cache games list
│   │   ├── useGameDetail.ts             #    TanStack Query — fetch single game
│   │   ├── useUpcomingGames.ts          #    TanStack Query — upcoming games
│   │   ├── usePlatforms.ts              #    TanStack Query — platform list
│   │   ├── useGenres.ts                 #    TanStack Query — genre list
│   │   └── useNetworkStatus.ts          #    Deteksi status online/offline
│   │
│   ├── types/                           # 📝 TypeScript Type Definitions
│   │   ├── game.ts                      #    Game, GameDetail, GameListResponse
│   │   └── api.ts                       #    PaginationMeta, ApiResponse<T>
│   │
│   ├── lib/                             # 🔧 Utilities & Configuration
│   │   ├── api.ts                       #    Axios/fetch instance + base URL config
│   │   ├── queryClient.ts              #    TanStack Query client configuration
│   │   ├── formatDate.ts               #    Helper format tanggal (relative & absolute)
│   │   └── constants.ts                #    API URLs, color tokens, platform icons
│   │
│   └── theme/                           # 🎨 Design Tokens (Dark Mode Only)
│       ├── colors.ts                    #    Palette: bg, surface, text, accent, hype levels
│       ├── typography.ts                #    Font sizes, weights, line heights
│       └── spacing.ts                   #    Consistent spacing scale
│
├── assets/                              # 🖼️ Static Assets
│   ├── fonts/                           #    Custom fonts (jika ada)
│   ├── images/                          #    App icon, splash screen, placeholder
│   └── icons/                           #    Platform icons (PC, PS5, Xbox, Switch)
│
├── app.json                             # Expo configuration (name, bundle ID, splash)
├── babel.config.js                      # Babel config (NativeWind preset)
├── nativewind-env.d.ts                  # NativeWind TypeScript declarations
├── tailwind.config.js                   # Tailwind config (dark mode, custom colors)
├── package.json
└── tsconfig.json
```

### Catatan Frontend

- **Expo Router** digunakan untuk file-based routing. Folder `app/` adalah router, bukan `screens/` atau `navigation/`.
- **NativeWind v4** untuk styling dengan Tailwind CSS utilities.
- **TanStack Query** mengelola semua data fetching, caching, dan background refetch.
- Tema **dark mode only** — tidak ada light mode toggle.

---

## Backend: Go (API + Worker)

```
services/backend/
├── cmd/
│   ├── api/                             # 🌐 REST API Server Entry Point
│   │   └── main.go                      #    Bootstrap Chi router, middleware, routes
│   └── worker/                          # ⚙️ Background Worker Entry Point
│       └── main.go                      #    Bootstrap cron scheduler, run pipeline
│
├── internal/                            # 🔒 Private Application Code
│   ├── config/                          # ⚙️ Configuration
│   │   └── config.go                    #    Load .env, parse environment variables
│   │
│   ├── database/                        # 🗄️ Database Layer
│   │   ├── postgres.go                  #    Connection pool setup (pgx)
│   │   └── migrations/                  #    golang-migrate SQL files
│   │       ├── 001_create_games.up.sql
│   │       └── 001_create_games.down.sql
│   │
│   ├── model/                           # 📦 Data Models
│   │   ├── game.go                      #    Game struct (maps to DB + JSON response)
│   │   └── pagination.go               #    Pagination request/response structs
│   │
│   ├── repository/                      # 💾 Data Access Layer
│   │   └── game_repo.go                #    CRUD operations, filtered queries, upsert
│   │
│   ├── handler/                         # 🎯 HTTP Handlers
│   │   ├── game_handler.go             #    GET /api/games, /api/games/:id, /upcoming
│   │   ├── platform_handler.go         #    GET /api/platforms
│   │   ├── genre_handler.go            #    GET /api/genres
│   │   └── health_handler.go           #    GET /api/health (uptime check)
│   │
│   ├── service/                         # 🧠 Business Logic Layer
│   │   └── game_service.go             #    Orchestrasi antara repo, RAWG, dan AI
│   │
│   ├── rawg/                            # 🎮 RAWG API Client
│   │   ├── client.go                    #    HTTP client, rate limiting, error handling
│   │   └── types.go                     #    RAWG API response structs
│   │
│   ├── ai/                              # 🤖 Gemini AI Integration
│   │   ├── gemini.go                    #    SDK client, prompt template, response parsing
│   │   └── prompt.go                    #    System prompt untuk summary + hype scoring
│   │
│   └── worker/                          # 🔄 Pipeline & Cron Logic
│       ├── pipeline.go                  #    Orchestrasi: fetch → enrich → upsert
│       └── scheduler.go                #    Cron job scheduling (robfig/cron)
│
├── go.mod
└── go.sum
```

### Catatan Backend

- **Layered Architecture:** handler → service → repository. Handler hanya parse request & format response. Service berisi business logic. Repository berisi database queries.
- **RAWG client** terpisah dari scraper — karena RAWG adalah REST API resmi, bukan scraping.
- **`internal/`** digunakan agar package tidak bisa di-import dari luar module.
- **golang-migrate** mengelola versioned SQL migrations di `database/migrations/`.
- **Chi router** menggunakan standar `net/http` handler signature.

---

## Infrastructure

```
docker-compose.yml
├── postgres (PostgreSQL 16)             # Port 5432, volume persisted
└── pgadmin (optional)                   # Port 5050, web UI untuk DB management
```

### Docker Compose Services

| Service | Image | Port | Purpose |
|---------|-------|------|---------|
| `postgres` | `postgres:16-alpine` | 5432 | Primary database |
| `pgadmin` | `dpage/pgadmin4` | 5050 | Database GUI (optional, dev only) |

---

## Key Dependencies

### Backend (Go)

| Package | Purpose |
|---------|---------|
| `go-chi/chi/v5` | HTTP router (idiomatic, composable middleware) |
| `jackc/pgx/v5` | PostgreSQL driver (high performance, native) |
| `golang-migrate/migrate` | Database migrations |
| `robfig/cron/v3` | Cron job scheduler |
| `google/generative-ai-go` | Gemini AI SDK |
| `joho/godotenv` | Load `.env` file |

### Frontend (React Native)

| Package | Purpose |
|---------|---------|
| `expo` | Managed workflow framework |
| `expo-router` | File-based navigation |
| `@tanstack/react-query` | Data fetching + caching |
| `nativewind` | Tailwind CSS for React Native |
| `react-native-reanimated` | Smooth animations |
| `@expo/vector-icons` | Platform & UI icons |

---

## Makefile Commands (Planned)

```makefile
# Backend
make api           # Run API server
make worker        # Run background worker
make migrate-up    # Apply database migrations
make migrate-down  # Rollback last migration
make test-backend  # Run Go tests

# Frontend
make mobile        # Start Expo dev server
make test-mobile   # Run React Native tests

# Infrastructure
make db-up         # Start PostgreSQL via Docker
make db-down       # Stop PostgreSQL
```
