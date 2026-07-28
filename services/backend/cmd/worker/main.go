package main

import (
	"context"
	"log/slog"
	"os"
	"os/signal"
	"syscall"

	"github.com/sidiq/gamepulse-ai/services/backend/internal/ai"
	"github.com/sidiq/gamepulse-ai/services/backend/internal/config"
	"github.com/sidiq/gamepulse-ai/services/backend/internal/database"
	"github.com/sidiq/gamepulse-ai/services/backend/internal/rawg"
	"github.com/sidiq/gamepulse-ai/services/backend/internal/repository"
	"github.com/sidiq/gamepulse-ai/services/backend/internal/worker"
)

func main() {
	slog.Info("Starting worker")

	ctx, cancel := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer cancel()

	cfg, err := config.Load()
	if err != nil {
		slog.Error("Failed to load config", "error", err)
		os.Exit(1)
	}

	pool, err := database.NewPool(ctx, cfg.DatabaseURL)
	if err != nil {
		slog.Error("Failed to connect to database", "error", err)
		os.Exit(1)
	}
	defer pool.Close()

	rawgClient := rawg.NewClient(cfg.RawgAPIKey, cfg.RawgBaseURL)
	
	aiClient, err := ai.NewClient(ctx, cfg.GeminiAPIKey)
	if err != nil {
		slog.Error("Failed to initialize AI client", "error", err)
		os.Exit(1)
	}

	gameRepo := repository.NewGameRepo(pool)

	rawgPipeline := worker.NewPipeline(rawgClient, aiClient, gameRepo, cfg.WorkerBatchSize, cfg.WorkerMaxRetries)
	metacriticPipeline := worker.NewMetacriticPipeline(aiClient, gameRepo)
	tencentPipeline := worker.NewTencentPipeline(gameRepo)

	scheduler, err := worker.NewScheduler([]worker.Runner{tencentPipeline, metacriticPipeline, rawgPipeline}, cfg.CronSchedule)
	if err != nil {
		slog.Error("Failed to initialize scheduler", "error", err)
		os.Exit(1)
	}

	scheduler.Start(ctx)
	
	slog.Info("Worker shutdown gracefully")
}
