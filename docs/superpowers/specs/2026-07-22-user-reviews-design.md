# User Reviews & Rating System Specification

## Overview
This feature introduces a public community review and rating system to the Infogame (GamePulse AI) application. Users can submit star ratings (1–5) and optional text comments for any game. The system calculates and displays average community ratings and total review counts on game detail pages, and supports multi-language UI (Indonesian and English) with persistent local display names.

---

## 1. Database Schema & Migration

### Migration File: `services/backend/migrations/002_create_reviews_table.sql`

```sql
CREATE TABLE IF NOT EXISTS reviews (
    id SERIAL PRIMARY KEY,
    game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
    user_name VARCHAR(100) NOT NULL,
    rating SMALLINT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_game_id ON reviews(game_id);
```

---

## 2. Backend Architecture (Go Services)

### 2.1 Models (`services/backend/internal/model/review.go`)

```go
package model

import "time"

type Review struct {
	ID        int       `json:"id"`
	GameID    int       `json:"game_id"`
	UserName  string    `json:"user_name"`
	Rating    int       `json:"rating"`
	Comment   *string   `json:"comment,omitempty"`
	CreatedAt time.Time `json:"created_at"`
}

type CreateReviewRequest struct {
	UserName string  `json:"user_name"`
	Rating   int     `json:"rating"`
	Comment  *string `json:"comment,omitempty"`
}

type RatingStats struct {
	AverageRating float64 `json:"average_rating"`
	TotalReviews  int     `json:"total_reviews"`
}
```

Update `model.Game` in `services/backend/internal/model/game.go` to include rating stats:
```go
type Game struct {
    // ... existing fields ...
    RatingStats *RatingStats `json:"rating_stats,omitempty"`
}
```

### 2.2 Repository Interface & Implementation (`services/backend/internal/repository/game_repo.go`)

Add repository interface methods:
- `CreateReview(ctx context.Context, gameID int, req model.CreateReviewRequest) (*model.Review, error)`
- `GetReviewsByGameID(ctx context.Context, gameID int, req model.PaginationRequest) ([]model.Review, model.PaginationResponse, error)`
- `GetGameRatingStats(ctx context.Context, gameID int) (*model.RatingStats, error)`

Implementation Details:
- `CreateReview`: Inserts into `reviews` table, returns created `model.Review`.
- `GetReviewsByGameID`: Queries `reviews WHERE game_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3`.
- `GetGameRatingStats`: `SELECT COALESCE(ROUND(AVG(rating)::numeric, 1), 0.0), COUNT(id) FROM reviews WHERE game_id = $1`.
- Update `GetGameByID`: Include rating stats call or query to populate `g.RatingStats`.

### 2.3 API Handlers & Router (`services/backend/internal/api/`)

Endpoints:
1. `POST /api/v1/games/{id}/reviews`
   - Handler: `CreateReview`
   - Validates: `rating` between 1 and 5, `user_name` non-empty (after trim).
   - Response: `201 Created` with `{ "data": review }`.
2. `GET /api/v1/games/{id}/reviews`
   - Handler: `GetReviews`
   - Parameters: `page` (default 1), `limit` (default 10).
   - Response: `200 OK` with `{ "data": reviews, "pagination": pagination }`.

---

## 3. Frontend Architecture (Mobile App & Web)

### 3.1 API Client & Hooks (`apps/mobile/src/hooks/api.ts`)

New Types:
```typescript
export interface Review {
  id: number;
  game_id: number;
  user_name: string;
  rating: number;
  comment?: string;
  created_at: string;
}

export interface CreateReviewRequest {
  user_name: string;
  rating: number;
  comment?: string;
}

export interface RatingStats {
  average_rating: number;
  total_reviews: number;
}
```

New Custom Hooks:
- `useGameReviews(gameId: number)`: Uses `useInfiniteQuery` fetching `/games/${gameId}/reviews?page=${page}`.
- `useSubmitReview(gameId: number)`: Uses `useMutation` calling `POST /games/${gameId}/reviews`, invalidates `['game', gameId]` and `['game_reviews', gameId]` on success.

### 3.2 UI Components (`apps/mobile/src/components/`)

1. **`StarRating.tsx`**:
   - Renders 5 star icons.
   - Props: `rating: number`, `maxStars?: number` (default 5), `size?: number` (default 18), `interactive?: boolean`, `onRatingChange?: (rating: number) => void`.
   - In interactive mode: Tapping star $N$ sets rating to $N$. Active stars rendered in gold (`#f59e0b`), inactive in muted grey (`#3f3f46`).

2. **`ReviewFormModal.tsx`**:
   - Props: `visible: boolean`, `onClose: () => void`, `gameId: number`, `gameTitle: string`.
   - Internal State: `userName` (loaded/saved to `@gamepulse_user_name` storage key), `rating` (default 5), `comment` (string).
   - Validation: Shows warning toast/text if rating < 1 or userName trimmed is empty.
   - On Submit: Calls `useSubmitReview`, saves `userName` to storage, closes modal on success.

3. **`ReviewList.tsx`**:
   - Props: `gameId: number`, `ratingStats?: RatingStats`.
   - Layout:
     - Header card: Average rating score (large text, e.g. "4.8"), `StarRating` (read-only), total reviews count ("based on X reviews"), and a prominent "Write a Review" button.
     - Review List: List of review cards showing user avatar/initial, `user_name`, `StarRating`, relative date or formatted timestamp, and `comment` text (if present).
     - Empty state: Displays "No reviews yet. Be the first to review!" if count is 0.

### 3.3 i18n Localization (`apps/mobile/src/utils/i18n.ts`)

New Translation Keys added to both `id` and `en`:
- `communityReviews`: "Ulasan Komunitas" / "Community Reviews"
- `writeReview`: "Tulis Ulasan" / "Write a Review"
- `yourName`: "Nama Anda" / "Your Name"
- `enterYourName`: "Masukkan nama Anda" / "Enter your name"
- `yourReviewOptional`: "Tulis ulasan Anda (opsional)..." / "Write your review (optional)..."
- `submitReview`: "Kirim Ulasan" / "Submit Review"
- `submitting`: "Mengirim..." / "Submitting..."
- `noReviewsYet`: "Belum ada ulasan. Jadilah yang pertama!" / "No reviews yet. Be the first to review!"
- `reviewSubmittedSuccess`: "Ulasan berhasil dikirim!" / "Review submitted successfully!"
- `ratingRequired`: "Silakan pilih rating bintang." / "Please select a star rating."
- `nameRequired`: "Nama tidak boleh kosong." / "Name cannot be empty."
- `basedOnReviews`: "berdasarkan %d ulasan" / "based on %d reviews"
