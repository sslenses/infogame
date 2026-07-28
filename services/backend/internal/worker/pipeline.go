package worker

import (
	"context"
	"fmt"
	"log/slog"
	"time"

	"github.com/sidiq/gamepulse-ai/services/backend/internal/ai"
	"github.com/sidiq/gamepulse-ai/services/backend/internal/rawg"
	"github.com/sidiq/gamepulse-ai/services/backend/internal/repository"
)

type Pipeline struct {
	rawgClient *rawg.Client
	aiClient   *ai.Client
	gameRepo   repository.GameRepo
	batchSize  int
	maxRetries int
}

func NewPipeline(rawgClient *rawg.Client, aiClient *ai.Client, gameRepo repository.GameRepo, batchSize int, maxRetries int) *Pipeline {
	return &Pipeline{
		rawgClient: rawgClient,
		aiClient:   aiClient,
		gameRepo:   gameRepo,
		batchSize:  batchSize,
		maxRetries: maxRetries,
	}
}

func (p *Pipeline) Run(ctx context.Context) error {
	slog.Info("Pipeline started")
	start := time.Now()
	page := 1
	totalProcessed := 0
	totalErrors := 0

	for {
		select {
		case <-ctx.Done():
			slog.Info("Pipeline stopped by context")
			return ctx.Err()
		default:
		}

		gamesResp, err := p.fetchWithRetry(ctx, page)
		if err != nil {
			slog.Error("Failed to fetch games page", "page", page, "error", err)
			return err
		}

		for _, rawgGame := range gamesResp.Results {
			detail, err := p.rawgClient.FetchGameDetail(ctx, rawgGame.ID)
			if err != nil {
				slog.Warn("Failed to fetch game details, falling back to list data", "gameID", rawgGame.ID, "error", err)
				detail = &rawgGame
			}

			game := rawg.ToModel(*detail)

			if p.aiClient != nil && game.Description != nil && *game.Description != "" {
				enrichment, err := p.aiClient.EnrichGame(ctx, game.Title, *game.Description)
				if err != nil {
					slog.Warn("Failed to enrich game", "gameID", game.ID, "error", err)
				} else {
					game.AISummary = &enrichment.AISummary
					game.HypeScore = &enrichment.HypeScore
				}
				// Added 1-minute delay to prevent Gemini Free Tier rate limits
				time.Sleep(1 * time.Minute)
			}

			err = p.gameRepo.UpsertGame(ctx, game)
			if err != nil {
				slog.Error("Failed to upsert game", "gameID", game.ID, "error", err)
				totalErrors++
			} else {
				totalProcessed++
				slog.Info("Processed game", "gameID", game.ID, "title", game.Title)
			}
		}

		if gamesResp.Next == nil {
			break
		}

		page++
		time.Sleep(500 * time.Millisecond)
	}

	duration := time.Since(start)
	slog.Info("Pipeline completed", "duration", duration, "processed", totalProcessed, "errors", totalErrors)
	return nil
}

func (p *Pipeline) fetchWithRetry(ctx context.Context, page int) (*rawg.GamesResponse, error) {
	var resp *rawg.GamesResponse
	var err error

	for attempt := 1; attempt <= p.maxRetries; attempt++ {
		resp, err = p.rawgClient.FetchUpcomingGames(ctx, page, p.batchSize)
		if err == nil {
			return resp, nil
		}
		
		slog.Warn("Fetch attempt failed", "attempt", attempt, "error", err)
		if attempt < p.maxRetries {
			time.Sleep(time.Duration(attempt*attempt) * time.Second)
		}
	}

	return nil, fmt.Errorf("max retries exceeded: %w", err)
}
