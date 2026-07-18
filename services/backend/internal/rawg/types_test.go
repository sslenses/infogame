package rawg

import (
	"encoding/json"
	"testing"
)

func TestToModel(t *testing.T) {
	rg := RawgGame{
		ID:              12345,
		Name:            "Test Game",
		Slug:            "test-game",
		Released:        "2026-12-15",
		BackgroundImage: "https://example.com/image.jpg",
		Rating:          4.5,
		Platforms: []PlatformWrapper{
			{Platform: Platform{ID: 4, Name: "PC", Slug: "pc"}},
			{Platform: Platform{ID: 187, Name: "PlayStation 5", Slug: "playstation5"}},
		},
		Genres: []Genre{{ID: 4, Name: "Action", Slug: "action"}},
		ShortScreenshots: []Screenshot{
			{ID: 1, Image: "https://example.com/screen1.jpg"},
		},
		Description: "A great game",
	}

	game := ToModel(rg)

	if game.RawgID != 12345 {
		t.Errorf("RawgID = %d, want 12345", game.RawgID)
	}
	if game.Title != "Test Game" {
		t.Errorf("Title = %q, want %q", game.Title, "Test Game")
	}

	var platforms []string
	json.Unmarshal(game.Platforms, &platforms)
	if len(platforms) != 2 || platforms[0] != "PC" {
		t.Errorf("Platforms = %v", platforms)
	}
	
	if game.ReleaseDate == nil || *game.ReleaseDate != "2026-12-15" {
		t.Errorf("ReleaseDate = %v", game.ReleaseDate)
	}
}

func TestToModel_EmptyFields(t *testing.T) {
	rg := RawgGame{ID: 99999, Name: "Minimal", Slug: "minimal"}
	game := ToModel(rg)
	
	if game.ReleaseDate != nil {
		t.Error("ReleaseDate should be nil")
	}
	if game.CoverImageURL != nil {
		t.Error("CoverImageURL should be nil")
	}
	if game.RawgRating != nil {
		t.Error("RawgRating should be nil")
	}
	if game.Description != nil {
		t.Error("Description should be nil")
	}
	
	if string(game.Platforms) != "[]" {
		t.Errorf("Platforms = %s, want []", string(game.Platforms))
	}
}
