package worker

import (
	"context"
	"fmt"
	"hash/crc32"
	"log/slog"
	"regexp"
	"strings"
	"time"

	"github.com/sidiq/gamepulse-ai/services/backend/internal/model"
	"github.com/sidiq/gamepulse-ai/services/backend/internal/repository"
	"github.com/sidiq/gamepulse-ai/services/backend/internal/scraper"
)

type TencentPipeline struct {
	gameRepo repository.GameRepo
}

func NewTencentPipeline(gameRepo repository.GameRepo) *TencentPipeline {
	return &TencentPipeline{
		gameRepo: gameRepo,
	}
}

func (p *TencentPipeline) Run(ctx context.Context) error {
	slog.Info("Tencent Pipeline started")
	start := time.Now()

	targetURL := "https://sj.qq.com/"
	slog.Info("Fetching HTML from Tencent App Store", "url", targetURL)
	
	htmlStr, err := scraper.FetchHTML(targetURL)
	if err != nil {
		slog.Error("Failed to fetch HTML from Tencent App Store", "url", targetURL, "error", err)
		return err
	}

	reNext := regexp.MustCompile(`<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)</script>`)
	match := reNext.FindStringSubmatch(htmlStr)
	if len(match) < 2 {
		slog.Warn("No __NEXT_DATA__ script tag found on Tencent App Store")
		return fmt.Errorf("no __NEXT_DATA__ script found")
	}

	jsonStr := match[1]
	
	// Extract name and icon pairs from the JSON string using Regex for maximum resilience
	reItem := regexp.MustCompile(`"name":"([^"]+)","icon":"([^"]+)"`)
	reClean := regexp.MustCompile(`[^a-zA-Z0-9\x{4e00}-\x{9fa5}-]+`) // allow Chinese characters and alphanumerics

	matches := reItem.FindAllStringSubmatch(jsonStr, -1)
	
	totalProcessed := 0
	totalErrors := 0
	seen := make(map[string]bool)

	for i, item := range matches {
		name := strings.TrimSpace(item[1])
		icon := strings.TrimSpace(item[2])

		if name == "" || icon == "" || seen[name] {
			continue
		}
		seen[name] = true

		slug := strings.ToLower(name)
		slug = strings.ReplaceAll(slug, " ", "-")
		slug = reClean.ReplaceAllString(slug, "")
		if slug == "" {
			slug = fmt.Sprintf("tencent-game-%d", i)
		}

		rawgID := -int(crc32.ChecksumIEEE([]byte("tencent-"+slug)) & 0x7FFFFFFF)
		
		hypeScore := 95 - (totalProcessed * 2)
		if hypeScore < 50 {
			hypeScore = 50
		}

		coverURL := strings.Replace(icon, "http://", "https://", 1)

		game := model.Game{
			RawgID:        rawgID,
			Title:         name,
			Slug:          slug,
			ReleaseDate:   nil,
			Platforms:     []byte(`["Android"]`),
			HypeScore:     &hypeScore,
			CoverImageURL: &coverURL,
		}

		err = p.gameRepo.UpsertGame(ctx, game)
		if err != nil {
			slog.Error("Failed to upsert game from Tencent", "title", game.Title, "error", err)
			totalErrors++
		} else {
			totalProcessed++
			slog.Info("Processed game from Tencent", "title", game.Title, "hypeScore", *game.HypeScore)
		}
	}

	duration := time.Since(start)
	slog.Info("Tencent Pipeline completed", "duration", duration, "processed", totalProcessed, "errors", totalErrors)
	return nil
}
