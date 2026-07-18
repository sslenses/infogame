package ai

import (
	"context"
	"encoding/json"

	"google.golang.org/genai"
)

type EnrichmentResult struct {
	AISummary string `json:"ai_summary"`
	HypeScore int    `json:"hype_score"`
}

type Client struct {
	genaiClient *genai.Client
	modelName   string
}

func NewClient(ctx context.Context, apiKey string) (*Client, error) {
	client, err := genai.NewClient(ctx, &genai.ClientConfig{APIKey: apiKey, Backend: genai.BackendGeminiAPI})
	if err != nil {
		return nil, err
	}
	return &Client{
		genaiClient: client,
		modelName:   "gemini-2.0-flash",
	}, nil
}

func (c *Client) EnrichGame(ctx context.Context, gameTitle, gameDescription string) (*EnrichmentResult, error) {
	userPrompt := buildUserPrompt(gameTitle, gameDescription)

	config := &genai.GenerateContentConfig{
		Temperature: genai.Ptr(float32(0.3)),
		SystemInstruction: genai.NewContentFromText(systemPrompt, genai.Role("user")),
		ResponseMIMEType: "application/json",
		ResponseSchema: &genai.Schema{
			Type: genai.TypeObject,
			Properties: map[string]*genai.Schema{
				"ai_summary": {Type: genai.TypeString},
				"hype_score": {
					Type:    genai.TypeInteger,
					Minimum: genai.Ptr(float64(1)),
					Maximum: genai.Ptr(float64(100)),
				},
			},
		},
	}

	result, err := c.genaiClient.Models.GenerateContent(ctx, c.modelName, genai.Text(userPrompt), config)
	if err != nil {
		return nil, err
	}
	
	textContent := result.Text()

	var res EnrichmentResult
	if err := json.Unmarshal([]byte(textContent), &res); err != nil {
		return nil, err
	}

	if res.HypeScore < 1 {
		res.HypeScore = 1
	} else if res.HypeScore > 100 {
		res.HypeScore = 100
	}

	return &res, nil
}
