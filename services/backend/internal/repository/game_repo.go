package repository

import (
	"context"
	"encoding/json"
	"fmt"
	"math"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/sidiq/gamepulse-ai/services/backend/internal/model"
)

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

type gameRepo struct {
	pool *pgxpool.Pool
}

func NewGameRepo(pool *pgxpool.Pool) GameRepo {
	return &gameRepo{pool: pool}
}

func (r *gameRepo) UpsertGame(ctx context.Context, game model.Game) error {
	query := `
		INSERT INTO games (
			rawg_id, title, slug, release_date, platforms, genres, cover_image_url,
			screenshots, description, ai_summary, hype_score, source_urls, rawg_rating
		) VALUES (
			$1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13
		)
		ON CONFLICT (rawg_id) DO UPDATE SET
			title = EXCLUDED.title,
			slug = EXCLUDED.slug,
			release_date = EXCLUDED.release_date,
			platforms = EXCLUDED.platforms,
			genres = EXCLUDED.genres,
			cover_image_url = EXCLUDED.cover_image_url,
			screenshots = EXCLUDED.screenshots,
			description = EXCLUDED.description,
			ai_summary = COALESCE(games.ai_summary, EXCLUDED.ai_summary),
			hype_score = COALESCE(games.hype_score, EXCLUDED.hype_score),
			source_urls = EXCLUDED.source_urls,
			rawg_rating = EXCLUDED.rawg_rating,
			updated_at = NOW();
	`

	_, err := r.pool.Exec(ctx, query,
		game.RawgID, game.Title, game.Slug, game.ReleaseDate, game.Platforms, game.Genres,
		game.CoverImageURL, game.Screenshots, game.Description, game.AISummary, game.HypeScore,
		game.SourceURLs, game.RawgRating,
	)
	if err != nil {
		return fmt.Errorf("failed to upsert game: %w", err)
	}

	return nil
}

func (r *gameRepo) buildFilterQuery(baseQuery string, req model.PaginationRequest) (string, []interface{}) {
	var conditions []string
	var args []interface{}
	argID := 1

	if req.Platform != "" {
		// Use @> operator for JSONB array containment
		jsonbVal, _ := json.Marshal([]string{req.Platform})
		conditions = append(conditions, fmt.Sprintf("platforms @> $%d", argID))
		args = append(args, string(jsonbVal))
		argID++
	}

	if req.Genre != "" {
		jsonbVal, _ := json.Marshal([]string{req.Genre})
		conditions = append(conditions, fmt.Sprintf("genres @> $%d", argID))
		args = append(args, string(jsonbVal))
		argID++
	}

	if req.Search != "" {
		conditions = append(conditions, fmt.Sprintf("title ILIKE $%d", argID))
		args = append(args, "%"+req.Search+"%")
		argID++
	}

	query := baseQuery
	if len(conditions) > 0 {
		if strings.Contains(baseQuery, "WHERE") {
			query += " AND " + strings.Join(conditions, " AND ")
		} else {
			query += " WHERE " + strings.Join(conditions, " AND ")
		}
	}

	return query, args
}

func (r *gameRepo) getGamesByQuery(ctx context.Context, baseQuery string, countQuery string, req model.PaginationRequest) ([]model.Game, model.PaginationResponse, error) {
	req.Normalize()
	
	filterQuery, args := r.buildFilterQuery(baseQuery, req)
	countFilterQuery, _ := r.buildFilterQuery(countQuery, req) // Args are the same

	// Get total count
	var total int
	err := r.pool.QueryRow(ctx, countFilterQuery, args...).Scan(&total)
	if err != nil {
		return nil, model.PaginationResponse{}, fmt.Errorf("failed to get count: %w", err)
	}

	// Add pagination and ordering
	finalQuery := fmt.Sprintf("%s ORDER BY release_date DESC NULLS LAST LIMIT $%d OFFSET $%d", filterQuery, len(args)+1, len(args)+2)
	args = append(args, req.Limit, req.Offset())

	rows, err := r.pool.Query(ctx, finalQuery, args...)
	if err != nil {
		return nil, model.PaginationResponse{}, fmt.Errorf("failed to query games: %w", err)
	}
	defer rows.Close()

	var games []model.Game
	for rows.Next() {
		var g model.Game
		err := rows.Scan(
			&g.ID, &g.RawgID, &g.Title, &g.Slug, &g.ReleaseDate, &g.Platforms, &g.Genres,
			&g.CoverImageURL, &g.Screenshots, &g.Description, &g.AISummary, &g.HypeScore,
			&g.SourceURLs, &g.RawgRating, &g.CreatedAt, &g.UpdatedAt,
		)
		if err != nil {
			return nil, model.PaginationResponse{}, fmt.Errorf("failed to scan game: %w", err)
		}
		games = append(games, g)
	}
	
	if err := rows.Err(); err != nil {
		return nil, model.PaginationResponse{}, fmt.Errorf("rows error: %w", err)
	}

	totalPages := int(math.Ceil(float64(total) / float64(req.Limit)))
	if totalPages == 0 {
		totalPages = 1
	}

	resp := model.PaginationResponse{
		Page:       req.Page,
		Limit:      req.Limit,
		Total:      total,
		TotalPages: totalPages,
	}

	return games, resp, nil
}

func (r *gameRepo) GetGames(ctx context.Context, req model.PaginationRequest) ([]model.Game, model.PaginationResponse, error) {
	baseQuery := `SELECT id, rawg_id, title, slug, release_date::text, platforms, genres, cover_image_url, screenshots, description, ai_summary, hype_score, source_urls, rawg_rating, created_at, updated_at FROM games`
	countQuery := `SELECT COUNT(*) FROM games`
	return r.getGamesByQuery(ctx, baseQuery, countQuery, req)
}

func (r *gameRepo) GetUpcomingGames(ctx context.Context, req model.PaginationRequest) ([]model.Game, model.PaginationResponse, error) {
	baseQuery := `SELECT id, rawg_id, title, slug, release_date::text, platforms, genres, cover_image_url, screenshots, description, ai_summary, hype_score, source_urls, rawg_rating, created_at, updated_at FROM games WHERE (release_date >= CURRENT_DATE OR release_date IS NULL)`
	countQuery := `SELECT COUNT(*) FROM games WHERE (release_date >= CURRENT_DATE OR release_date IS NULL)`
	return r.getGamesByQuery(ctx, baseQuery, countQuery, req)
}

func (r *gameRepo) GetGameByID(ctx context.Context, id int) (*model.Game, error) {
	query := `SELECT id, rawg_id, title, slug, release_date::text, platforms, genres, cover_image_url, screenshots, description, ai_summary, hype_score, source_urls, rawg_rating, created_at, updated_at FROM games WHERE id = $1`
	
	var g model.Game
	err := r.pool.QueryRow(ctx, query, id).Scan(
		&g.ID, &g.RawgID, &g.Title, &g.Slug, &g.ReleaseDate, &g.Platforms, &g.Genres,
		&g.CoverImageURL, &g.Screenshots, &g.Description, &g.AISummary, &g.HypeScore,
		&g.SourceURLs, &g.RawgRating, &g.CreatedAt, &g.UpdatedAt,
	)
	
	if err != nil {
		if err == pgx.ErrNoRows {
			return nil, nil
		}
		return nil, fmt.Errorf("failed to get game by id: %w", err)
	}
	
	stats, err := r.GetGameRatingStats(ctx, id)
	if err == nil {
		g.RatingStats = stats
	}

	return &g, nil
}

func (r *gameRepo) GetDistinctPlatforms(ctx context.Context) ([]string, error) {
	query := `SELECT DISTINCT jsonb_array_elements_text(platforms) AS platform FROM games ORDER BY platform`
	rows, err := r.pool.Query(ctx, query)
	if err != nil {
		return nil, fmt.Errorf("failed to query platforms: %w", err)
	}
	defer rows.Close()

	var platforms []string
	for rows.Next() {
		var p string
		if err := rows.Scan(&p); err != nil {
			return nil, fmt.Errorf("failed to scan platform: %w", err)
		}
		platforms = append(platforms, p)
	}
	return platforms, nil
}

func (r *gameRepo) GetDistinctGenres(ctx context.Context) ([]string, error) {
	query := `SELECT DISTINCT jsonb_array_elements_text(genres) AS genre FROM games ORDER BY genre`
	rows, err := r.pool.Query(ctx, query)
	if err != nil {
		return nil, fmt.Errorf("failed to query genres: %w", err)
	}
	defer rows.Close()

	var genres []string
	for rows.Next() {
		var g string
		if err := rows.Scan(&g); err != nil {
			return nil, fmt.Errorf("failed to scan genre: %w", err)
		}
		genres = append(genres, g)
	}
	return genres, nil
}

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
	if err := rows.Err(); err != nil {
		return nil, model.PaginationResponse{}, fmt.Errorf("rows error: %w", err)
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
