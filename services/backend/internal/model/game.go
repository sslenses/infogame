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
	RatingStats   *RatingStats    `json:"rating_stats,omitempty"`
	CreatedAt     time.Time       `json:"created_at"`
	UpdatedAt     time.Time       `json:"updated_at"`
}
