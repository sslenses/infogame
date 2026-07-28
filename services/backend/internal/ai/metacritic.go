package ai

import (
	"context"
	"encoding/json"
	"strings"
	"time"

	"github.com/sidiq/gamepulse-ai/services/backend/internal/model"
	"google.golang.org/genai"
)

const metacriticSystemPrompt = `Anda adalah sistem backend AI ahli untuk GamePulse AI. Tugas Anda adalah mengekstrak, membersihkan, dan menstrukturkan data mentah (baik berupa HTML dump atau teks hasil scraping) dari halaman Metacritic menjadi format JSON yang siap dimasukkan ke database.

Patuhi aturan ekstraksi berikut dengan ketat:
1. Ekstrak data: Judul Game (game_title), Tanggal Rilis (release_date), Platform (platforms), dan Genre (genres).
2. Normalisasi Tanggal Rilis: Ubah format tanggal teks Metacritic (misal: "Jan 25, 2026" atau "TBA") menjadi format ISO standar "YYYY-MM-DD". Jika tanggal spesifik belum ada (hanya tahun/bulan/TBA), gunakan estimasi tanggal terbaik atau buat default ke hari pertama bulan tersebut.
3. Normalisasi Platform: Pastikan nama platform seragam dalam bentuk Array (contoh: "PC", "PS5", "Xbox Series X", "Switch", "iOS", "Android").
4. Hype Score: Berikan nilai integer antara 1-100 secara objektif berdasarkan antusiasme publik, track record developer, atau skor ulasan yang tertera pada teks.
5. AI Summary (Bahasa Indonesia): Buat ringkasan padat maksimal 2-3 kalimat mengenai gameplay, cerita, atau keunikan game tersebut dalam bahasa Indonesia yang kasual namun informatif. Jika teks mentah kekurangan informasi tentang detail game, gunakan basis pengetahuan global Anda tentang game tersebut untuk mengisi bagian ringkasan ini.
6. Hapus Duplikasi: Jika ada entri game yang sama untuk platform berbeda di dalam teks mentah, gabungkan menjadi satu objek game dengan array 'platforms' yang berisi semua platform tersebut.

OUTPUT HARUS HANYA BERUPA JSON ARRAY DENGAN STRUKTUR BERIKUT (TANPA FORMAT MARKDOWN ATAU TEKS LAIN):`

type MetacriticExtraction struct {
	GameTitle   string   `json:"game_title"`
	ReleaseDate string   `json:"release_date"`
	Platforms   []string `json:"platforms"`
	Genres      []string `json:"genres"`
	AISummary   string   `json:"ai_summary"`
	HypeScore   int      `json:"hype_score"`
	SourceURLs  []string `json:"source_urls"`
}

func (c *Client) ExtractMetacriticData(ctx context.Context, rawHTML string) ([]model.Game, error) {
	config := &genai.GenerateContentConfig{
		Temperature:       genai.Ptr(float32(0.1)), // Low temp for extraction
		SystemInstruction: genai.NewContentFromText(metacriticSystemPrompt, genai.Role("user")),
		ResponseMIMEType:  "application/json",
		ResponseSchema: &genai.Schema{
			Type: genai.TypeArray,
			Items: &genai.Schema{
				Type: genai.TypeObject,
				Properties: map[string]*genai.Schema{
					"game_title":   {Type: genai.TypeString},
					"release_date": {Type: genai.TypeString},
					"platforms": {
						Type:  genai.TypeArray,
						Items: &genai.Schema{Type: genai.TypeString},
					},
					"genres": {
						Type:  genai.TypeArray,
						Items: &genai.Schema{Type: genai.TypeString},
					},
					"ai_summary": {Type: genai.TypeString},
					"hype_score": {
						Type:    genai.TypeInteger,
						Minimum: genai.Ptr(float64(1)),
						Maximum: genai.Ptr(float64(100)),
					},
					"source_urls": {
						Type:  genai.TypeArray,
						Items: &genai.Schema{Type: genai.TypeString},
					},
				},
			},
		},
	}

	result, err := c.genaiClient.Models.GenerateContent(ctx, c.modelName, genai.Text(rawHTML), config)
	if err != nil {
		return nil, err
	}

	textContent := result.Text()

	var extractions []MetacriticExtraction
	if err := json.Unmarshal([]byte(textContent), &extractions); err != nil {
		return nil, err
	}

	var games []model.Game
	for _, ex := range extractions {
		platformsBytes, _ := json.Marshal(ex.Platforms)
		genresBytes, _ := json.Marshal(ex.Genres)
		sourceBytes, _ := json.Marshal(ex.SourceURLs)

		slug := strings.ToLower(strings.ReplaceAll(ex.GameTitle, " ", "-"))
		
		aiSummary := ex.AISummary
		hypeScore := ex.HypeScore

		releaseDate := ex.ReleaseDate

		game := model.Game{
			Title:       ex.GameTitle,
			Slug:        slug,
			ReleaseDate: &releaseDate,
			Platforms:   platformsBytes,
			Genres:      genresBytes,
			AISummary:   &aiSummary,
			HypeScore:   &hypeScore,
			SourceURLs:  sourceBytes,
			CreatedAt:   time.Now(),
			UpdatedAt:   time.Now(),
		}
		
		games = append(games, game)
	}

	return games, nil
}
