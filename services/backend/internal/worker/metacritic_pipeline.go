package worker

import (
	"context"
	"hash/crc32"
	"html"
	"log/slog"
	"regexp"
	"strings"
	"time"

	"github.com/sidiq/gamepulse-ai/services/backend/internal/ai"
	"github.com/sidiq/gamepulse-ai/services/backend/internal/model"
	"github.com/sidiq/gamepulse-ai/services/backend/internal/repository"
	"github.com/sidiq/gamepulse-ai/services/backend/internal/scraper"
)

type MetacriticPipeline struct {
	aiClient *ai.Client
	gameRepo repository.GameRepo
}

func NewMetacriticPipeline(aiClient *ai.Client, gameRepo repository.GameRepo) *MetacriticPipeline {
	return &MetacriticPipeline{
		aiClient: aiClient,
		gameRepo: gameRepo,
	}
}

func (p *MetacriticPipeline) Run(ctx context.Context) error {
	slog.Info("Metacritic Pipeline started")
	start := time.Now()
	
	targetURLs := []string{
		"https://www.metacritic.com/browse/game/android/",
		"https://www.metacritic.com/browse/game/ios/",
		"https://www.metacritic.com/browse/game/",
	}
	
	totalProcessed := 0
	totalErrors := 0

	reTitle := regexp.MustCompile(`data-testid="product-title"[^>]*>(?:<span>.*?</span>)?<span>(.*?)</span>`)
	reClean := regexp.MustCompile(`[^a-z0-9-]+`)

	for i, targetURL := range targetURLs {
		if i > 0 {
			// Add a 1-minute delay between requests to prevent API rate limits
			time.Sleep(1 * time.Minute)
		}

		slog.Info("Fetching HTML from", "url", targetURL)
		htmlStr, err := scraper.FetchHTML(targetURL)
		if err != nil {
			slog.Error("Failed to fetch HTML from Metacritic", "url", targetURL, "error", err)
			continue
		}

		matches := reTitle.FindAllStringSubmatch(htmlStr, -1)
		
		platform := "PC"
		if strings.Contains(targetURL, "android") {
			platform = "Android"
		} else if strings.Contains(targetURL, "ios") {
			platform = "iOS"
		}

		var games []model.Game
		for j, match := range matches {
			if j >= 15 { // Top 15 per platform
				break
			}
			title := html.UnescapeString(match[1])
			
			slug := strings.ToLower(title)
			slug = strings.ReplaceAll(slug, " ", "-")
			slug = reClean.ReplaceAllString(slug, "")

			hypeScore := 80 - (j * 2)
			if hypeScore < 40 {
				hypeScore = 40
			}

			coverImage := "https://picsum.photos/seed/" + slug + "/600/400"
			// Ensure rawgID fits in a signed 32-bit integer (Postgres INT)
			rawgID := -int(crc32.ChecksumIEEE([]byte(slug)) & 0x7FFFFFFF)

			games = append(games, model.Game{
				RawgID:        rawgID,
				Title:         title,
				Slug:          slug,
				ReleaseDate:   nil,
				Platforms:     []byte(`["` + platform + `"]`),
				HypeScore:     &hypeScore,
				CoverImageURL: &coverImage,
			})
		}

		if len(games) == 0 {
			slog.Warn("No games found on Metacritic page", "url", targetURL)
			continue
		}

		for _, game := range games {
			err = p.gameRepo.UpsertGame(ctx, game)
			if err != nil {
				slog.Error("Failed to upsert game from Metacritic", "gameTitle", game.Title, "error", err)
				totalErrors++
			} else {
				totalProcessed++
				slog.Info("Processed game from Metacritic", "title", game.Title, "hypeScore", *game.HypeScore)
			}
		}
	}

	duration := time.Since(start)
	slog.Info("Metacritic Pipeline completed", "duration", duration, "processed", totalProcessed, "errors", totalErrors)
	return nil
}
