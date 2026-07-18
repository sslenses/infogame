package model

type PaginationRequest struct {
	Page     int    `json:"page"`
	Limit    int    `json:"limit"`
	Platform string `json:"platform,omitempty"`
	Genre    string `json:"genre,omitempty"`
	Search   string `json:"search,omitempty"`
}

type PaginationResponse struct {
	Page       int `json:"page"`
	Limit      int `json:"limit"`
	Total      int `json:"total"`
	TotalPages int `json:"total_pages"`
}

func (p *PaginationRequest) Normalize() {
	if p.Page < 1 {
		p.Page = 1
	}
	if p.Limit < 1 || p.Limit > 100 {
		p.Limit = 20
	}
}

func (p *PaginationRequest) Offset() int {
	return (p.Page - 1) * p.Limit
}
