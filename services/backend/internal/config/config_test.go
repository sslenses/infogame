package config

import (
	"os"
	"testing"
)

func TestLoad_WithAllEnvVars(t *testing.T) {
	os.Setenv("DATABASE_URL", "postgres://test:test@localhost:5432/test")
	os.Setenv("RAWG_API_KEY", "test-rawg-key")
	os.Setenv("GEMINI_API_KEY", "test-gemini-key")
	defer func() {
		os.Unsetenv("DATABASE_URL")
		os.Unsetenv("RAWG_API_KEY")
		os.Unsetenv("GEMINI_API_KEY")
	}()

	cfg, err := Load()
	if err != nil {
		t.Fatalf("Load() returned error: %v", err)
	}

	if cfg.DatabaseURL != "postgres://test:test@localhost:5432/test" {
		t.Errorf("DatabaseURL = %q, want %q", cfg.DatabaseURL, "postgres://test:test@localhost:5432/test")
	}
	if cfg.RawgAPIKey != "test-rawg-key" {
		t.Errorf("RawgAPIKey = %q, want %q", cfg.RawgAPIKey, "test-rawg-key")
	}
	if cfg.APIPort != "8080" {
		t.Errorf("APIPort = %q, want %q", cfg.APIPort, "8080")
	}
	if cfg.WorkerBatchSize != 50 {
		t.Errorf("WorkerBatchSize = %d, want %d", cfg.WorkerBatchSize, 50)
	}
}

func TestGetEnvOrDefault(t *testing.T) {
	result := getEnvOrDefault("NONEXISTENT_VAR_12345", "fallback")
	if result != "fallback" {
		t.Errorf("getEnvOrDefault() = %q, want %q", result, "fallback")
	}
}
