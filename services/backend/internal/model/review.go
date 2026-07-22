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
