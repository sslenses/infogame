# PRODUCT REQUIREMENT DOCUMENT (PRD)

## Project Name: GamePulse AI

**Automated Game Tracker & AI Curation App**

| Field         | Value                                                                 |
|---------------|-----------------------------------------------------------------------|
| **Version**   | 1.1.0                                                                 |
| **Status**    | Draft — Approved Design Decisions                                     |
| **Stack**     | Go + Chi (Backend), React Native + Expo (Mobile), PostgreSQL, Gemini 2.0 Flash |
| **Data Source**| RAWG Video Games API                                                 |
| **Target**    | Android & iOS (Expo managed workflow)                                 |

---

## 1. Objective & Product Vision

Membangun aplikasi mobile cross-platform (Android & iOS) yang secara otomatis mengagregasikan informasi rilisan game terbaru dari **RAWG API**, memperkaya data dengan ringkasan AI dan skor hype menggunakan **Gemini 2.0 Flash**, serta menyajikannya dalam antarmuka dark-mode yang estetis dan cepat.

### Prinsip Utama

- **Zero Admin Intervention** — Pipeline data berjalan otomatis via cron job harian.
- **AI as Enrichment, Not Extraction** — Data terstruktur langsung dari RAWG API; Gemini hanya untuk summarization dan sentiment analysis.
- **Offline-First** — Aplikasi tetap fungsional dengan data cached saat offline.
- **Token Cost Efficiency** — Gemini hanya dipanggil untuk enrichment, bukan data structuring.

---

## 2. Core User Persona

### 🎮 The Hype Chaser

> *"Aku mau tahu game apa saja yang rilis minggu ini tanpa harus scroll 10 website."*

- Mengecek upcoming games setiap hari
- Peduli platform (PC/PS5/Xbox/Switch)
- Ingin visual yang menarik (cover art, hype score)

### ⏰ The Time-Poor Gamer

> *"Kasih aku 2 kalimat tentang game ini, jangan artikel 500 kata."*

- Hanya punya waktu 5 menit untuk browse
- Butuh ringkasan objektif bukan review panjang
- Mengandalkan filter untuk menemukan game yang relevan

---

## 3. System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    GAMEPULSE AI SYSTEM                       │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────┐    ┌──────────────┐    ┌──────────────────┐  │
│  │ RAWG API │───▶│  Go Worker   │───▶│   PostgreSQL     │  │
│  │ (Source)  │    │  (Cron Job)  │    │   (Data Store)   │  │
│  └──────────┘    └──────┬───────┘    └────────┬─────────┘  │
│                         │                      │            │
│                         ▼                      │            │
│                  ┌──────────────┐               │            │
│                  │ Gemini 2.0   │               │            │
│                  │ Flash (AI)   │               │            │
│                  │ Summary +    │               │            │
│                  │ Hype Score   │               │            │
│                  └──────────────┘               │            │
│                                                 │            │
│                  ┌──────────────┐               │            │
│                  │  Go API      │◀──────────────┘            │
│                  │  Server      │                             │
│                  │  (Chi)       │                             │
│                  └──────┬───────┘                             │
│                         │                                    │
├─────────────────────────┼────────────────────────────────────┤
│                         │  REST API (JSON)                   │
├─────────────────────────┼────────────────────────────────────┤
│                         ▼                                    │
│                  ┌──────────────┐                             │
│                  │ React Native │                             │
│                  │ + Expo       │                             │
│                  │ (Mobile App) │                             │
│                  └──────────────┘                             │
└─────────────────────────────────────────────────────────────┘
```

### Komponen Utama

| Komponen | Teknologi | Tanggung Jawab |
|----------|-----------|----------------|
| **Data Ingestion Worker** | Go + Cron | Fetch data dari RAWG API secara terjadwal, deduplikasi |
| **AI Enrichment** | Gemini 2.0 Flash | Generate AI summary (maks 3 kalimat) + hype score (1-100) |
| **REST API Server** | Go + Chi Router | Serve data ke mobile app, filtering, pagination |
| **Database** | PostgreSQL 16 | Penyimpanan data game, JSONB untuk arrays |
| **Mobile App** | React Native + Expo | UI dark-mode, timeline, search, filter |

---

## 4. Functional Requirements

### Epic 1: Automated Data Pipeline (Backend)

| ID | Requirement | Detail | Priority |
|----|------------|--------|----------|
| **FR-1.1** | RAWG API Ingestion | Worker mengambil data upcoming games dari RAWG API (`/games` endpoint dengan filter `dates` dan `ordering`). Data yang diambil: judul, release date, platforms, genres, cover image, screenshots, rating. | **P0** |
| **FR-1.2** | AI Enrichment | Untuk setiap game baru, kirim deskripsi game ke Gemini 2.0 Flash untuk generate: (1) `ai_summary` — ringkasan objektif maksimal 3 kalimat, (2) `hype_score` — skor 1-100 berdasarkan deskripsi dan popularitas. | **P0** |
| **FR-1.3** | Deduplication | Sebelum insert ke database, cek apakah game sudah ada berdasarkan `rawg_id` (unique identifier dari RAWG). Update data jika sudah ada. | **P0** |
| **FR-1.4** | Cron Scheduling | Pipeline berjalan otomatis setiap hari pukul 02:00 WIB. Menggunakan library Go cron (e.g., `robfig/cron`). | **P0** |
| **FR-1.5** | Error Handling & Retry | Jika RAWG API atau Gemini gagal, worker harus log error dan retry dengan exponential backoff (max 3 retries). | **P1** |

### Epic 2: REST API (Backend)

| ID | Endpoint | Method | Description | Priority |
|----|----------|--------|-------------|----------|
| **FR-2.1** | `/api/games` | GET | List games dengan pagination, filter by platform & genre. Query params: `?platform=pc&genre=rpg&page=1&limit=20` | **P0** |
| **FR-2.2** | `/api/games/:id` | GET | Detail game lengkap termasuk AI summary, hype score, screenshots, source URLs | **P0** |
| **FR-2.3** | `/api/games/upcoming` | GET | Games yang belum rilis, sorted by release date ascending | **P0** |
| **FR-2.4** | `/api/platforms` | GET | List semua platform unik yang ada di database (untuk populate filter UI) | **P1** |
| **FR-2.5** | `/api/genres` | GET | List semua genre unik yang ada di database (untuk populate filter UI) | **P1** |

### Epic 3: Mobile App (React Native + Expo)

| ID | Requirement | Detail | Priority |
|----|------------|--------|----------|
| **FR-3.1** | Timeline Dashboard | Halaman utama menampilkan daftar game dalam format card yang dikelompokkan berdasarkan tanggal rilis (hari ini, minggu ini, bulan ini, coming soon). Infinite scroll pagination. | **P0** |
| **FR-3.2** | Game Card | Setiap card menampilkan: cover image (dari RAWG), judul game, release date, platform icons, genre tags, dan **hype score badge** (visual indicator warna berdasarkan skor). | **P0** |
| **FR-3.3** | Game Detail Screen | Menampilkan: cover image besar, AI summary, hype score, daftar platform, genres, screenshots gallery, dan link ke sumber asli. | **P0** |
| **FR-3.4** | Real-Time Countdown | Komponen countdown (hari:jam:menit:detik) yang ditampilkan pada game card dan detail screen untuk game yang belum rilis. | **P0** |
| **FR-3.5** | Search & Filter | Search bar untuk pencarian judul game. Filter chips untuk platform (PC, PS5, Xbox Series, Nintendo Switch) dan genre. Filter bisa dikombinasikan. | **P0** |
| **FR-3.6** | Offline Mode | Menampilkan data cached terakhir saat device offline. Banner notifikasi "Anda sedang offline" ditampilkan di atas screen. | **P1** |
| **FR-3.7** | Pull-to-Refresh | Gesture pull-to-refresh pada timeline untuk memaksa refetch data terbaru. | **P1** |

---

## 5. Data Schema

### 5.1 PostgreSQL Schema

```sql
-- Migration: 001_create_games_table.up.sql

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

-- Index for timeline queries (sorted by release date)
CREATE INDEX idx_games_release_date ON games(release_date DESC);

-- Index for upcoming games filter
CREATE INDEX idx_games_upcoming ON games(release_date ASC) WHERE release_date >= CURRENT_DATE;

-- GIN index for JSONB platform/genre filtering
CREATE INDEX idx_games_platforms ON games USING GIN(platforms);
CREATE INDEX idx_games_genres ON games USING GIN(genres);

-- Index for deduplication check
CREATE INDEX idx_games_rawg_id ON games(rawg_id);
```

### 5.2 AI Output Schema (Gemini Response)

Yang diminta dari Gemini 2.0 Flash per game:

```json
{
  "ai_summary": "String — Ringkasan objektif maksimal 3 kalimat.",
  "hype_score": 75
}
```

> **Catatan:** Field lain (title, release_date, platforms, genres, cover_image_url, screenshots) langsung dari RAWG API, tidak perlu AI processing.

### 5.3 API Response Schema

**GET `/api/games`**

```json
{
  "data": [
    {
      "id": 1,
      "rawg_id": 123456,
      "title": "Example Game Title",
      "slug": "example-game-title",
      "release_date": "2026-08-15",
      "platforms": ["PC", "PS5", "Xbox Series X"],
      "genres": ["RPG", "Action"],
      "cover_image_url": "https://media.rawg.io/...",
      "ai_summary": "Ringkasan AI tentang game ini dalam 3 kalimat...",
      "hype_score": 85,
      "rawg_rating": 4.25
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "total_pages": 8
  }
}
```

---

## 6. Technical Decisions

| Keputusan | Pilihan | Alasan |
|-----------|---------|--------|
| Data Source | RAWG API | REST API resmi, gratis 20K req/bulan, data terstruktur (genre, platform, release date, screenshots, ratings) |
| AI Engine | Gemini 2.0 Flash | Cost efficient, hanya untuk summary + hype score (bukan data structuring) |
| Go Router | Chi (`go-chi/chi`) | Idiomatic Go, menggunakan standar `net/http` handler, composable middleware |
| DB Migration | golang-migrate | Versioned SQL migrations, rollback support, embeddable |
| Mobile Navigation | Expo Router | File-based routing, built-in deep linking, convention over configuration |
| Styling | NativeWind v4 | Tailwind CSS utility classes di React Native, dark mode only |
| Data Fetching | TanStack Query | Caching, background refetch, offline support, pagination helpers |
| Auth | Tidak ada (v1.0) | Semua data publik, auth ditambah di v1.1+ untuk wishlist/notifikasi |
| Theme | Dark mode only | Sesuai estetika gaming, fokus satu theme yang polished |
| Target Platform | Android + iOS | Expo managed workflow mendukung keduanya out-of-the-box |

---

## 7. Non-Functional Requirements

| ID | Kategori | Requirement | Target |
|----|----------|-------------|--------|
| **NFR-1** | Performance | Response time REST API | < 200ms (P95) dengan indexing pada `release_date` |
| **NFR-2** | Cost | Penggunaan token Gemini | Minimal — hanya summary + hype score, batching saat cron |
| **NFR-3** | Availability | Offline graceful degradation | Menampilkan cached data + offline banner |
| **NFR-4** | Reliability | Worker error handling | Exponential backoff retry (max 3x), error logging |
| **NFR-5** | Rate Limiting | RAWG API quota | Maks 20K request/bulan, worker harus track usage |
| **NFR-6** | UX | App startup time | < 2 detik sampai content visible (cached data) |
| **NFR-7** | Data Freshness | Cron sync schedule | 1x/hari pukul 02:00 WIB |

---

## 8. Out of Scope (v1.0)

Fitur-fitur berikut **tidak** termasuk dalam MVP dan direncanakan untuk versi mendatang:

| Fitur | Versi Target |
|-------|-------------|
| User authentication (login/register) | v1.1 |
| Wishlist / bookmark game | v1.1 |
| Push notification untuk game release | v1.1 |
| RSS Feeds ingestion (IGN, GamesRadar) | v1.1 |
| Custom web scraper | v1.2 |
| AI deduplication lintas sumber | v1.2 |
| Social features (share, comment) | v2.0 |
| Web app version | v2.0 |

---

## 9. Environment Variables

```env
# .env.example

# Database
DATABASE_URL=postgres://user:password@localhost:5432/gamepulse?sslmode=disable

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

---

## 10. Success Metrics

| Metric | Target | Measurement |
|--------|--------|-------------|
| Data coverage | > 90% upcoming games terindeks | Cross-check dengan RAWG catalog |
| API reliability | > 99% uptime | Monitoring endpoint health |
| App crash rate | < 1% | Expo crash reporting |
| Content freshness | Data update < 24 jam | Timestamp audit di database |
| AI summary quality | > 80% akurasi berdasarkan spot-check manual | Monthly review 20 random summaries |
