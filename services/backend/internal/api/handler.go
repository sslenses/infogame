package api

import (
	"encoding/json"
	"log/slog"
	"net/http"
	"strconv"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/sidiq/gamepulse-ai/services/backend/internal/model"
	"github.com/sidiq/gamepulse-ai/services/backend/internal/repository"
)

type Handler struct {
	gameRepo repository.GameRepo
}

func NewHandler(gameRepo repository.GameRepo) *Handler {
	return &Handler{
		gameRepo: gameRepo,
	}
}

func respondJSON(w http.ResponseWriter, status int, data interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if data != nil {
		json.NewEncoder(w).Encode(data)
	}
}

func respondError(w http.ResponseWriter, status int, message string) {
	respondJSON(w, status, map[string]string{"error": message})
}

func (h *Handler) GetGames(w http.ResponseWriter, r *http.Request) {
	req := parsePagination(r)
	games, pagination, err := h.gameRepo.GetGames(r.Context(), req)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "failed to fetch games")
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"data":       games,
		"pagination": pagination,
	})
}

func (h *Handler) GetUpcoming(w http.ResponseWriter, r *http.Request) {
	req := parsePagination(r)
	games, pagination, err := h.gameRepo.GetUpcomingGames(r.Context(), req)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "failed to fetch upcoming games")
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"data":       games,
		"pagination": pagination,
	})
}

func (h *Handler) GetGameByID(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		respondError(w, http.StatusBadRequest, "invalid game id")
		return
	}

	game, err := h.gameRepo.GetGameByID(r.Context(), id)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "failed to fetch game")
		return
	}
	if game == nil {
		respondError(w, http.StatusNotFound, "game not found")
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"data": game,
	})
}

func (h *Handler) GetPlatforms(w http.ResponseWriter, r *http.Request) {
	platforms, err := h.gameRepo.GetDistinctPlatforms(r.Context())
	if err != nil {
		respondError(w, http.StatusInternalServerError, "failed to fetch platforms")
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"data": platforms,
	})
}

func (h *Handler) GetGenres(w http.ResponseWriter, r *http.Request) {
	genres, err := h.gameRepo.GetDistinctGenres(r.Context())
	if err != nil {
		respondError(w, http.StatusInternalServerError, "failed to fetch genres")
		return
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"data": genres,
	})
}

func parsePagination(r *http.Request) model.PaginationRequest {
	q := r.URL.Query()
	
	page := 1
	if p, err := strconv.Atoi(q.Get("page")); err == nil && p > 0 {
		page = p
	}
	
	limit := 20
	if l, err := strconv.Atoi(q.Get("limit")); err == nil && l > 0 && l <= 100 {
		limit = l
	}
	
	return model.PaginationRequest{
		Page:     page,
		Limit:    limit,
		Platform: q.Get("platform"),
		Genre:    q.Get("genre"),
		Search:   q.Get("search"),
	}
}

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

