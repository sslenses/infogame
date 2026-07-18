package rawg

import (
	"encoding/json"

	"github.com/sidiq/gamepulse-ai/services/backend/internal/model"
)

type GamesResponse struct {
	Count    int        `json:"count"`
	Next     *string    `json:"next"`
	Previous *string    `json:"previous"`
	Results  []RawgGame `json:"results"`
}

type RawgGame struct {
	ID               int               `json:"id"`
	Name             string            `json:"name"`
	Slug             string            `json:"slug"`
	Released         string            `json:"released"`
	BackgroundImage  string            `json:"background_image"`
	Rating           float64           `json:"rating"`
	Platforms        []PlatformWrapper `json:"platforms"`
	Genres           []Genre           `json:"genres"`
	ShortScreenshots []Screenshot      `json:"short_screenshots"`
	Description      string            `json:"description_raw"`
}

type PlatformWrapper struct {
	Platform Platform `json:"platform"`
}

type Platform struct {
	ID   int    `json:"id"`
	Name string `json:"name"`
	Slug string `json:"slug"`
}

type Genre struct {
	ID   int    `json:"id"`
	Name string `json:"name"`
	Slug string `json:"slug"`
}

type Screenshot struct {
	ID    int    `json:"id"`
	Image string `json:"image"`
}

func ToModel(rg RawgGame) model.Game {
	var platforms []string
	for _, p := range rg.Platforms {
		platforms = append(platforms, p.Platform.Name)
	}
	platformsJSON, _ := json.Marshal(platforms)
	if string(platformsJSON) == "null" {
		platformsJSON = json.RawMessage("[]")
	}

	var genres []string
	for _, g := range rg.Genres {
		genres = append(genres, g.Name)
	}
	genresJSON, _ := json.Marshal(genres)
	if string(genresJSON) == "null" {
		genresJSON = json.RawMessage("[]")
	}

	var screenshots []string
	for _, s := range rg.ShortScreenshots {
		screenshots = append(screenshots, s.Image)
	}
	screenshotsJSON, _ := json.Marshal(screenshots)
	if string(screenshotsJSON) == "null" {
		screenshotsJSON = json.RawMessage("[]")
	}

	sourceURLs := json.RawMessage("[]")

	var releaseDate *string
	if rg.Released != "" {
		releaseDate = &rg.Released
	}

	var coverImage *string
	if rg.BackgroundImage != "" {
		coverImage = &rg.BackgroundImage
	}

	var rating *float64
	if rg.Rating != 0 {
		rating = &rg.Rating
	}

	var description *string
	if rg.Description != "" {
		description = &rg.Description
	}

	return model.Game{
		RawgID:        rg.ID,
		Title:         rg.Name,
		Slug:          rg.Slug,
		ReleaseDate:   releaseDate,
		Platforms:     platformsJSON,
		Genres:        genresJSON,
		CoverImageURL: coverImage,
		Screenshots:   screenshotsJSON,
		Description:   description,
		RawgRating:    rating,
		SourceURLs:    sourceURLs,
	}
}
