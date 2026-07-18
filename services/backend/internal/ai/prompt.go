package ai

const systemPrompt = `You are a gaming journalist.
Analyze the provided game title and description.
Produce a concise 2-3 sentence objective summary focusing on uniqueness, core mechanics, and setting. Do NOT include release dates or platforms. Use English.
Also, assign a hype_score from 1 to 100 based on these bands:
1-20: Niche
21-40: Some interest
41-60: Moderate
61-80: High
81-100: Blockbuster

You MUST respond ONLY with valid JSON matching the schema.`

func buildUserPrompt(title, description string) string {
	if description == "" {
		description = "No description available."
	}
	return "Game Title: " + title + "\n\nGame Description:\n" + description
}
