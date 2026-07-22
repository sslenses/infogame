package api

import (
	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"
)

func NewRouter(handler *Handler) *chi.Mux {
	r := chi.NewRouter()

	r.Use(middleware.Logger)
	r.Use(middleware.Recoverer)
	r.Use(cors.Handler(cors.Options{
		AllowedOrigins:   []string{"*"},
		AllowedMethods:   []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Accept", "Authorization", "Content-Type", "X-CSRF-Token"},
		ExposedHeaders:   []string{"Link"},
		AllowCredentials: true,
		MaxAge:           300,
	}))

	r.Route("/api/v1", func(r chi.Router) {
		r.Get("/games", handler.GetGames)
		r.Get("/games/upcoming", handler.GetUpcoming)
		r.Get("/games/{id}", handler.GetGameByID)
		r.Post("/games/{id}/reviews", handler.CreateReview)
		r.Get("/games/{id}/reviews", handler.GetReviews)
		r.Get("/platforms", handler.GetPlatforms)
		r.Get("/genres", handler.GetGenres)
	})

	return r
}
