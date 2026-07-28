package config

import (
	"fmt"
	"os"
	"strconv"

	"github.com/joho/godotenv"
)

type Config struct {
	DatabaseURL      string
	RawgAPIKey       string
	RawgBaseURL      string
	GeminiAPIKey     string
	APIPort          string
	APIHost          string
	CronSchedule     string
	WorkerBatchSize  int
	WorkerMaxRetries int
}

func Load() (*Config, error) {
	// Load .env file if it exists (ignore error if not found)
	_ = godotenv.Load(".env")

	batchSize, err := strconv.Atoi(getEnvOrDefault("WORKER_BATCH_SIZE", "50"))
	if err != nil {
		return nil, fmt.Errorf("invalid WORKER_BATCH_SIZE: %w", err)
	}

	maxRetries, err := strconv.Atoi(getEnvOrDefault("WORKER_MAX_RETRIES", "3"))
	if err != nil {
		return nil, fmt.Errorf("invalid WORKER_MAX_RETRIES: %w", err)
	}

	cfg := &Config{
		DatabaseURL:      mustGetEnv("DATABASE_URL"),
		RawgAPIKey:       mustGetEnv("RAWG_API_KEY"),
		RawgBaseURL:      getEnvOrDefault("RAWG_BASE_URL", "https://api.rawg.io/api"),
		GeminiAPIKey:     getEnvOrDefault("GEMINI_API_KEY", ""),
		APIPort:          getEnvOrDefault("API_PORT", "8080"),
		APIHost:          getEnvOrDefault("API_HOST", "0.0.0.0"),
		CronSchedule:     getEnvOrDefault("CRON_SCHEDULE", "0 2 * * *"),
		WorkerBatchSize:  batchSize,
		WorkerMaxRetries: maxRetries,
	}

	return cfg, nil
}

func mustGetEnv(key string) string {
	val := os.Getenv(key)
	if val == "" {
		panic(fmt.Sprintf("required environment variable %s is not set", key))
	}
	return val
}

func getEnvOrDefault(key, defaultVal string) string {
	val := os.Getenv(key)
	if val == "" {
		return defaultVal
	}
	return val
}
