# User Reviews & Rating System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a full-stack community review and rating system where users can post star ratings (1-5) and text comments, view community rating statistics, and browse reviews per game.

**Architecture:** Database table `reviews` in PostgreSQL linked to `games(id)`. Backend REST endpoints `POST /api/v1/games/{id}/reviews` and `GET /api/v1/games/{id}/reviews`. Mobile UI components `StarRating`, `ReviewFormModal`, and `ReviewList` integrated into `app/game/[id].tsx` with localized ID/EN strings.

**Tech Stack:** Go (Chi router, pgx/v5 PostgreSQL driver), React Native, Expo, React Query, `@react-native-async-storage/async-storage`, TypeScript.

## Global Constraints

- Go module path: `github.com/sidiq/gamepulse-ai/services/backend`
- Mobile code under `apps/mobile/`
- Standard envelope for API responses: `{ "data": ..., "pagination": ... }`
- Support both ID and EN localizations for all UI strings.
- All Go commands must be run with: `export PATH="$HOME/go-sdk/go/bin:$PATH"`

---

### Task 1: Database Migration & Backend Review Models

**Files:**
- Create: `services/backend/migrations/002_create_reviews_table.sql`
- Create: `services/backend/internal/model/review.go`
- Modify: `services/backend/internal/model/game.go`

**Interfaces:**
- Consumes: None
- Produces: `model.Review`, `model.CreateReviewRequest`, `model.RatingStats`, updated `model.Game`

- [ ] **Step 1: Create SQL Migration File**

Create `services/backend/migrations/002_create_reviews_table.sql`:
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

- [ ] **Step 2: Run SQL Migration against PostgreSQL Container**

Run:
```bash
docker exec -i gamepulse-db psql -U gamepulse -d gamepulse < services/backend/migrations/002_create_reviews_table.sql
```
Expected: `CREATE TABLE`, `CREATE INDEX`

- [ ] **Step 3: Create `services/backend/internal/model/review.go`**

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

- [ ] **Step 4: Update `services/backend/internal/model/game.go`**

Add `RatingStats` field to `Game` struct:
```go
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
	RatingStats   *RatingStats    `json:"rating_stats,omitempty"`
	CreatedAt     time.Time       `json:"created_at"`
	UpdatedAt     time.Time       `json:"updated_at"`
}
```

- [ ] **Step 5: Verify Go Build**

Run:
```bash
export PATH="$HOME/go-sdk/go/bin:$PATH" && cd services/backend && go build ./...
```
Expected: Build succeeds with 0 errors.

- [ ] **Step 6: Commit**

```bash
git add services/backend/migrations/002_create_reviews_table.sql services/backend/internal/model/review.go services/backend/internal/model/game.go
git commit -m "feat: add reviews table migration and Go review models"
```

---

### Task 2: Repository Methods & Database Queries for Reviews

**Files:**
- Modify: `services/backend/internal/repository/game_repo.go`

**Interfaces:**
- Consumes: `model.Review`, `model.CreateReviewRequest`, `model.RatingStats`, `pgxpool.Pool`
- Produces: `GameRepo` interface with methods: `CreateReview`, `GetReviewsByGameID`, `GetGameRatingStats`

- [ ] **Step 1: Update `GameRepo` Interface in `game_repo.go`**

Add methods to interface:
```go
type GameRepo interface {
	UpsertGame(ctx context.Context, game model.Game) error
	GetGames(ctx context.Context, req model.PaginationRequest) ([]model.Game, model.PaginationResponse, error)
	GetGameByID(ctx context.Context, id int) (*model.Game, error)
	GetUpcomingGames(ctx context.Context, req model.PaginationRequest) ([]model.Game, model.PaginationResponse, error)
	GetDistinctPlatforms(ctx context.Context) ([]string, error)
	GetDistinctGenres(ctx context.Context) ([]string, error)
	CreateReview(ctx context.Context, gameID int, req model.CreateReviewRequest) (*model.Review, error)
	GetReviewsByGameID(ctx context.Context, gameID int, req model.PaginationRequest) ([]model.Review, model.PaginationResponse, error)
	GetGameRatingStats(ctx context.Context, gameID int) (*model.RatingStats, error)
}
```

- [ ] **Step 2: Implement Repository Methods in `game_repo.go`**

```go
func (r *gameRepo) CreateReview(ctx context.Context, gameID int, req model.CreateReviewRequest) (*model.Review, error) {
	query := `
		INSERT INTO reviews (game_id, user_name, rating, comment, created_at)
		VALUES ($1, $2, $3, $4, NOW())
		RETURNING id, game_id, user_name, rating, comment, created_at;
	`
	var rev model.Review
	err := r.pool.QueryRow(ctx, query, gameID, req.UserName, req.Rating, req.Comment).Scan(
		&rev.ID, &rev.GameID, &rev.UserName, &rev.Rating, &rev.Comment, &rev.CreatedAt,
	)
	if err != nil {
		return nil, fmt.Errorf("failed to create review: %w", err)
	}
	return &rev, nil
}

func (r *gameRepo) GetReviewsByGameID(ctx context.Context, gameID int, req model.PaginationRequest) ([]model.Review, model.PaginationResponse, error) {
	req.Normalize()

	countQuery := `SELECT COUNT(*) FROM reviews WHERE game_id = $1`
	var total int
	err := r.pool.QueryRow(ctx, countQuery, gameID).Scan(&total)
	if err != nil {
		return nil, model.PaginationResponse{}, fmt.Errorf("failed to count reviews: %w", err)
	}

	totalPages := (total + req.Limit - 1) / req.Limit
	if totalPages < 1 {
		totalPages = 1
	}

	query := `
		SELECT id, game_id, user_name, rating, comment, created_at
		FROM reviews
		WHERE game_id = $1
		ORDER BY created_at DESC
		LIMIT $2 OFFSET $3;
	`
	rows, err := r.pool.Query(ctx, query, gameID, req.Limit, req.Offset())
	if err != nil {
		return nil, model.PaginationResponse{}, fmt.Errorf("failed to query reviews: %w", err)
	}
	defer rows.Close()

	var reviews []model.Review
	for rows.Next() {
		var rev model.Review
		if err := rows.Scan(&rev.ID, &rev.GameID, &rev.UserName, &rev.Rating, &rev.Comment, &rev.CreatedAt); err != nil {
			return nil, model.PaginationResponse{}, fmt.Errorf("failed to scan review: %w", err)
		}
		reviews = append(reviews, rev)
	}

	pagination := model.PaginationResponse{
		Page:       req.Page,
		Limit:      req.Limit,
		Total:      total,
		TotalPages: totalPages,
	}

	return reviews, pagination, nil
}

func (r *gameRepo) GetGameRatingStats(ctx context.Context, gameID int) (*model.RatingStats, error) {
	query := `
		SELECT COALESCE(ROUND(AVG(rating)::numeric, 1), 0.0), COUNT(id)
		FROM reviews
		WHERE game_id = $1;
	`
	var stats model.RatingStats
	err := r.pool.QueryRow(ctx, query, gameID).Scan(&stats.AverageRating, &stats.TotalReviews)
	if err != nil {
		return nil, fmt.Errorf("failed to get rating stats: %w", err)
	}
	return &stats, nil
}
```

- [ ] **Step 3: Include `RatingStats` in `GetGameByID`**

Update `GetGameByID` in `game_repo.go` to fetch rating stats and assign to `g.RatingStats`:
```go
	stats, err := r.GetGameRatingStats(ctx, id)
	if err == nil {
		g.RatingStats = stats
	}
```

- [ ] **Step 4: Verify Go Build**

Run:
```bash
export PATH="$HOME/go-sdk/go/bin:$PATH" && cd services/backend && go build ./...
```
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add services/backend/internal/repository/game_repo.go
git commit -m "feat: implement CreateReview, GetReviewsByGameID, and GetGameRatingStats in game_repo"
```

---

### Task 3: API Handlers & Router Integration for Reviews

**Files:**
- Modify: `services/backend/internal/api/handler.go`
- Modify: `services/backend/internal/api/router.go`

**Interfaces:**
- Consumes: `repository.GameRepo`, `model.CreateReviewRequest`
- Produces: API Endpoints `POST /api/v1/games/{id}/reviews` and `GET /api/v1/games/{id}/reviews`

- [ ] **Step 1: Add Review Handlers to `internal/api/handler.go`**

```go
func (h *Handler) CreateReview(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	gameID, err := strconv.Atoi(idStr)
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid game ID")
		return
	}

	var req model.CreateReviewRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	req.UserName = strings.TrimSpace(req.UserName)
	if req.UserName == "" {
		respondError(w, http.StatusBadRequest, "user_name is required")
		return
	}
	if req.Rating < 1 || req.Rating > 5 {
		respondError(w, http.StatusBadRequest, "rating must be between 1 and 5")
		return
	}

	review, err := h.gameRepo.CreateReview(r.Context(), gameID, req)
	if err != nil {
		slog.Error("Failed to create review", "gameID", gameID, "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to create review")
		return
	}

	respondJSON(w, http.StatusCreated, map[string]interface{}{
		"data": review,
	})
}

func (h *Handler) GetReviews(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	gameID, err := strconv.Atoi(idStr)
	if err != nil {
		respondError(w, http.StatusBadRequest, "Invalid game ID")
		return
	}

	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))

	req := model.PaginationRequest{
		Page:  page,
		Limit: limit,
	}

	reviews, pagination, err := h.gameRepo.GetReviewsByGameID(r.Context(), gameID, req)
	if err != nil {
		slog.Error("Failed to fetch reviews", "gameID", gameID, "error", err)
		respondError(w, http.StatusInternalServerError, "Failed to fetch reviews")
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"data":       reviews,
		"pagination": pagination,
	})
}
```

- [ ] **Step 2: Register Endpoints in `internal/api/router.go`**

Add inside `/api/v1/games` group in `router.go`:
```go
r.Post("/{id}/reviews", handler.CreateReview)
r.Get("/{id}/reviews", handler.GetReviews)
```

- [ ] **Step 3: Verify Go Build & Restart API Service**

Run:
```bash
export PATH="$HOME/go-sdk/go/bin:$PATH" && cd services/backend && go build ./... && docker restart gamepulse-api
```
Expected: Build passes, `gamepulse-api` container restarts.

- [ ] **Step 4: Test Endpoint via curl**

Run:
```bash
curl -s -X POST "http://localhost:8080/api/v1/games/1/reviews" \
  -H "Content-Type: application/json" \
  -d '{"user_name":"GamerOne","rating":5,"comment":"Awesome game!"}'
```
Expected: `{"data":{"id":1,"game_id":1,"user_name":"GamerOne","rating":5,"comment":"Awesome game!",...}}`

- [ ] **Step 5: Commit**

```bash
git add services/backend/internal/api/handler.go services/backend/internal/api/router.go
git commit -m "feat: add CreateReview and GetReviews API endpoints"
```

---

### Task 4: Mobile App i18n & API Data Hooks for Reviews

**Files:**
- Modify: `apps/mobile/src/utils/i18n.ts`
- Modify: `apps/mobile/src/hooks/api.ts`

**Interfaces:**
- Consumes: Backend REST endpoints `/games/{id}/reviews`
- Produces: Localized review strings, `useGameReviews`, `useSubmitReview` custom React Query hooks.

- [ ] **Step 1: Add Translation Keys in `apps/mobile/src/utils/i18n.ts`**

Update `translations` object:
```typescript
  id: {
    // ... existing keys ...
    communityReviews: 'Ulasan Komunitas',
    writeReview: 'Tulis Ulasan',
    yourName: 'Nama Anda',
    enterYourName: 'Masukkan nama Anda',
    yourReviewOptional: 'Tulis ulasan Anda (opsional)...',
    submitReview: 'Kirim Ulasan',
    submitting: 'Mengirim...',
    noReviewsYet: 'Belum ada ulasan. Jadilah yang pertama!',
    reviewSubmittedSuccess: 'Ulasan berhasil dikirim!',
    ratingRequired: 'Silakan pilih rating bintang.',
    nameRequired: 'Nama tidak boleh kosong.',
  },
  en: {
    // ... existing keys ...
    communityReviews: 'Community Reviews',
    writeReview: 'Write a Review',
    yourName: 'Your Name',
    enterYourName: 'Enter your name',
    yourReviewOptional: 'Write your review (optional)...',
    submitReview: 'Submit Review',
    submitting: 'Submitting...',
    noReviewsYet: 'No reviews yet. Be the first to review!',
    reviewSubmittedSuccess: 'Review submitted successfully!',
    ratingRequired: 'Please select a star rating.',
    nameRequired: 'Name cannot be empty.',
  },
```

- [ ] **Step 2: Add Types & Custom Hooks in `apps/mobile/src/hooks/api.ts`**

Add interfaces:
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

Update `Game` interface to include `rating_stats?: RatingStats`.

Add custom hooks:
```typescript
import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export const useGameReviews = (gameId?: number) => {
  return useInfiniteQuery({
    queryKey: ['game_reviews', gameId],
    queryFn: ({ pageParam = 1 }) => {
      return fetcher<Review[]>(`/games/${gameId}/reviews?page=${pageParam}&limit=10`);
    },
    enabled: !!gameId,
    getNextPageParam: (lastPage) => {
      if (lastPage.pagination && lastPage.pagination.page < lastPage.pagination.total_pages) {
        return lastPage.pagination.page + 1;
      }
      return undefined;
    },
    initialPageParam: 1,
  });
};

export const useSubmitReview = (gameId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (req: CreateReviewRequest) => {
      const response = await fetch(`${API_BASE_URL}/games/${gameId}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to submit review');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['game', gameId] });
      queryClient.invalidateQueries({ queryKey: ['game_reviews', gameId] });
    },
  });
};
```

- [ ] **Step 3: Verify TypeScript Compilation**

Run:
```bash
export PATH="$HOME/go-sdk/go/bin:$PATH" && cd apps/mobile && npx tsc --noEmit
```
Expected: 0 errors.

- [ ] **Step 4: Commit**

```bash
git add apps/mobile/src/utils/i18n.ts apps/mobile/src/hooks/api.ts
git commit -m "feat: add review translation keys and React Query review hooks"
```

---

### Task 5: Mobile UI Components (StarRating, ReviewFormModal, ReviewList)

**Files:**
- Create: `apps/mobile/src/components/StarRating.tsx`
- Create: `apps/mobile/src/components/ReviewFormModal.tsx`
- Create: `apps/mobile/src/components/ReviewList.tsx`

**Interfaces:**
- Consumes: `useLanguage`, `useGameReviews`, `useSubmitReview`, `Colors`
- Produces: Reusable `StarRating`, `ReviewFormModal`, and `ReviewList` components.

- [ ] **Step 1: Create `apps/mobile/src/components/StarRating.tsx`**

```tsx
import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Star } from 'lucide-react-native';

interface StarRatingProps {
  rating: number;
  maxStars?: number;
  size?: number;
  interactive?: boolean;
  onRatingChange?: (rating: number) => void;
}

export const StarRating: React.FC<StarRatingProps> = ({
  rating,
  maxStars = 5,
  size = 18,
  interactive = false,
  onRatingChange,
}) => {
  const stars = Array.from({ length: maxStars }, (_, i) => i + 1);

  return (
    <View style={styles.container}>
      {stars.map((star) => {
        const filled = star <= Math.round(rating);
        const color = filled ? '#f59e0b' : '#3f3f46';
        
        if (interactive) {
          return (
            <Pressable
              key={star}
              onPress={() => onRatingChange && onRatingChange(star)}
              hitSlop={8}
            >
              <Star size={size} color={color} fill={filled ? color : 'transparent'} />
            </Pressable>
          );
        }

        return (
          <Star key={star} size={size} color={color} fill={filled ? color : 'transparent'} />
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
```

- [ ] **Step 2: Create `apps/mobile/src/components/ReviewFormModal.tsx`**

```tsx
import React, { useState, useEffect } from 'react';
import { Modal, View, StyleSheet, TextInput, Pressable, ActivityIndicator, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { X } from 'lucide-react-native';
import { Typography } from './Typography';
import { StarRating } from './StarRating';
import { useLanguage } from '../context/LanguageContext';
import { useSubmitReview } from '../hooks/api';
import { Colors } from '../utils/theme';

const USER_NAME_KEY = '@gamepulse_user_name';

interface ReviewFormModalProps {
  visible: boolean;
  onClose: () => void;
  gameId: number;
  gameTitle: string;
}

export const ReviewFormModal: React.FC<ReviewFormModalProps> = ({
  visible,
  onClose,
  gameId,
  gameTitle,
}) => {
  const { t } = useLanguage();
  const [userName, setUserName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  const submitMutation = useSubmitReview(gameId);

  useEffect(() => {
    const loadUserName = async () => {
      try {
        let saved: string | null = null;
        if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
          saved = window.localStorage.getItem(USER_NAME_KEY);
        } else {
          saved = await AsyncStorage.getItem(USER_NAME_KEY);
        }
        if (saved) setUserName(saved);
      } catch (e) {
        // ignore
      }
    };
    if (visible) {
      loadUserName();
      setError('');
    }
  }, [visible]);

  const handleSubmit = async () => {
    const trimmedName = userName.trim();
    if (!trimmedName) {
      setError(t('nameRequired'));
      return;
    }
    if (rating < 1 || rating > 5) {
      setError(t('ratingRequired'));
      return;
    }

    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(USER_NAME_KEY, trimmedName);
      } else {
        await AsyncStorage.setItem(USER_NAME_KEY, trimmedName);
      }

      await submitMutation.mutateAsync({
        user_name: trimmedName,
        rating,
        comment: comment.trim() || undefined,
      });

      setComment('');
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error');
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <Typography variant="h3" style={styles.title}>{t('writeReview')}</Typography>
            <Pressable onPress={onClose} hitSlop={10}>
              <X size={20} color={Colors.muted} />
            </Pressable>
          </View>
          <Typography variant="small" style={styles.subtitle} numberOfLines={1}>{gameTitle}</Typography>

          <View style={styles.ratingSection}>
            <StarRating rating={rating} interactive size={28} onRatingChange={setRating} />
          </View>

          <View style={styles.field}>
            <Typography variant="small" style={styles.label}>{t('yourName')}</Typography>
            <TextInput
              style={styles.input}
              value={userName}
              onChangeText={setUserName}
              placeholder={t('enterYourName')}
              placeholderTextColor={Colors.muted}
            />
          </View>

          <View style={styles.field}>
            <Typography variant="small" style={styles.label}>Review</Typography>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={comment}
              onChangeText={setComment}
              placeholder={t('yourReviewOptional')}
              placeholderTextColor={Colors.muted}
              multiline
              numberOfLines={3}
            />
          </View>

          {!!error && <Typography variant="small" style={styles.errorText}>{error}</Typography>}

          <Pressable
            style={[styles.submitButton, submitMutation.isPending && styles.submitDisabled]}
            onPress={handleSubmit}
            disabled={submitMutation.isPending}
          >
            {submitMutation.isPending ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <Typography variant="p" style={styles.submitText}>{t('submitReview')}</Typography>
            )}
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontWeight: 'bold',
  },
  subtitle: {
    color: Colors.muted,
    marginBottom: 16,
  },
  ratingSection: {
    alignItems: 'center',
    marginVertical: 12,
  },
  field: {
    marginBottom: 14,
  },
  label: {
    color: Colors.muted,
    marginBottom: 6,
  },
  input: {
    backgroundColor: Colors.cardSecondary,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: Colors.text,
    fontSize: 14,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  errorText: {
    color: '#ef4444',
    marginBottom: 12,
    textAlign: 'center',
  },
  submitButton: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  submitDisabled: {
    opacity: 0.6,
  },
  submitText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
});
```

- [ ] **Step 3: Create `apps/mobile/src/components/ReviewList.tsx`**

```tsx
import React, { useState } from 'react';
import { View, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { MessageSquarePlus } from 'lucide-react-native';
import { Typography } from './Typography';
import { StarRating } from './StarRating';
import { ReviewFormModal } from './ReviewFormModal';
import { useLanguage } from '../context/LanguageContext';
import { useGameReviews, RatingStats } from '../hooks/api';
import { Colors } from '../utils/theme';

interface ReviewListProps {
  gameId: number;
  gameTitle: string;
  ratingStats?: RatingStats;
}

export const ReviewList: React.FC<ReviewListProps> = ({ gameId, gameTitle, ratingStats }) => {
  const { t } = useLanguage();
  const [modalVisible, setModalVisible] = useState(false);
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useGameReviews(gameId);

  const reviews = data?.pages.flatMap((page) => page.data || []).filter(Boolean) || [];

  const avgRating = ratingStats?.average_rating || 0;
  const totalCount = ratingStats?.total_reviews || 0;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Typography variant="h3" style={styles.title}>{t('communityReviews')}</Typography>
        <Pressable
          style={styles.writeButton}
          onPress={() => setModalVisible(true)}
          android_ripple={{ color: 'rgba(249, 115, 22, 0.3)' }}
        >
          <MessageSquarePlus size={16} color="#ffffff" style={{ marginRight: 6 }} />
          <Typography variant="small" style={styles.writeText}>{t('writeReview')}</Typography>
        </Pressable>
      </View>

      <View style={styles.statsCard}>
        <View style={styles.statsLeft}>
          <Typography variant="h1" style={styles.avgText}>{avgRating > 0 ? avgRating.toFixed(1) : '-'}</Typography>
          <StarRating rating={avgRating} size={16} />
          <Typography variant="small" style={styles.countText}>{totalCount} ulasan</Typography>
        </View>
      </View>

      {isLoading ? (
        <ActivityIndicator color={Colors.primary} style={{ marginVertical: 20 }} />
      ) : reviews.length === 0 ? (
        <View style={styles.emptyCard}>
          <Typography variant="p" style={styles.emptyText}>{t('noReviewsYet')}</Typography>
        </View>
      ) : (
        <View style={styles.list}>
          {reviews.map((rev) => (
            <View key={rev.id} style={styles.reviewCard}>
              <View style={styles.cardHeader}>
                <View style={styles.avatar}>
                  <Typography variant="small" style={styles.avatarText}>
                    {rev.user_name.charAt(0).toUpperCase()}
                  </Typography>
                </View>
                <View style={styles.metaInfo}>
                  <Typography variant="p" style={styles.userName}>{rev.user_name}</Typography>
                  <StarRating rating={rev.rating} size={14} />
                </View>
                <Typography variant="small" style={styles.dateText}>
                  {new Date(rev.created_at).toLocaleDateString()}
                </Typography>
              </View>
              {!!rev.comment && (
                <Typography variant="p" style={styles.commentText}>{rev.comment}</Typography>
              )}
            </View>
          ))}
          {hasNextPage && (
            <Pressable
              style={styles.moreButton}
              onPress={() => fetchNextPage()}
              disabled={isFetchingNextPage}
            >
              <Typography variant="small" style={styles.moreText}>
                {isFetchingNextPage ? '...' : 'Load More'}
              </Typography>
            </Pressable>
          )}
        </View>
      )}

      <ReviewFormModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        gameId={gameId}
        gameTitle={gameTitle}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 20,
    marginBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontWeight: 'bold',
  },
  writeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  writeText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  statsCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
    alignItems: 'center',
  },
  statsLeft: {
    alignItems: 'center',
  },
  avgText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 2,
  },
  countText: {
    color: Colors.muted,
    marginTop: 4,
  },
  emptyCard: {
    padding: 24,
    backgroundColor: Colors.card,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyText: {
    color: Colors.muted,
  },
  list: {
    gap: 12,
  },
  reviewCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  avatarText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  metaInfo: {
    flex: 1,
  },
  userName: {
    fontWeight: 'bold',
    fontSize: 14,
    marginBottom: 2,
  },
  dateText: {
    color: Colors.muted,
    fontSize: 12,
  },
  commentText: {
    color: Colors.text,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
  moreButton: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  moreText: {
    color: Colors.primary,
    fontWeight: 'bold',
  },
});
```

- [ ] **Step 4: Verify TypeScript Compilation**

Run:
```bash
export PATH="$HOME/go-sdk/go/bin:$PATH" && cd apps/mobile && npx tsc --noEmit
```
Expected: 0 errors.

- [ ] **Step 5: Commit**

```bash
git add apps/mobile/src/components/StarRating.tsx apps/mobile/src/components/ReviewFormModal.tsx apps/mobile/src/components/ReviewList.tsx
git commit -m "feat: add StarRating, ReviewFormModal, and ReviewList components"
```

---

### Task 6: Mobile Screen Integration (Game Detail Screen)

**Files:**
- Modify: `apps/mobile/app/game/[id].tsx`

**Interfaces:**
- Consumes: `ReviewList` component, `game.id`, `game.title`, `game.rating_stats`
- Produces: Integrated Game Detail screen with community review list and rating stats.

- [ ] **Step 1: Import `ReviewList` in `app/game/[id].tsx`**

Add import:
```tsx
import { ReviewList } from '../../src/components/ReviewList';
```

- [ ] **Step 2: Render `ReviewList` below Screenshots Section**

Inside `app/game/[id].tsx` render tree:
```tsx
        {game.id && (
          <ReviewList
            gameId={game.id}
            gameTitle={game.title}
            ratingStats={game.rating_stats}
          />
        )}
```

- [ ] **Step 3: Verify TypeScript Build**

Run:
```bash
export PATH="$HOME/go-sdk/go/bin:$PATH" && cd apps/mobile && npx tsc --noEmit
```
Expected: 0 errors.

- [ ] **Step 4: Commit**

```bash
git add apps/mobile/app/game/\[id\].tsx
git commit -m "feat: integrate ReviewList component into Game Detail screen"
```
