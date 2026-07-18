package ai

import "testing"

func TestBuildUserPrompt(t *testing.T) {
	tests := []struct {
		name        string
		title       string
		description string
		expected    string
	}{
		{
			name:        "With description",
			title:       "Test Game",
			description: "A great game.",
			expected:    "Game Title: Test Game\n\nGame Description:\nA great game.",
		},
		{
			name:        "Without description",
			title:       "Test Game",
			description: "",
			expected:    "Game Title: Test Game\n\nGame Description:\nNo description available.",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := buildUserPrompt(tt.title, tt.description)
			if got != tt.expected {
				t.Errorf("buildUserPrompt() = %v, want %v", got, tt.expected)
			}
		})
	}
}
