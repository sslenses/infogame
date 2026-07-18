CREATE TABLE IF NOT EXISTS games (
    id              SERIAL PRIMARY KEY,
    rawg_id         INTEGER UNIQUE NOT NULL,
    title           VARCHAR(500) NOT NULL,
    slug            VARCHAR(500) UNIQUE NOT NULL,
    release_date    DATE,
    platforms       JSONB DEFAULT '[]',
    genres          JSONB DEFAULT '[]',
    cover_image_url TEXT,
    screenshots     JSONB DEFAULT '[]',
    description     TEXT,
    ai_summary      TEXT,
    hype_score      SMALLINT CHECK (hype_score >= 0 AND hype_score <= 100),
    source_urls     JSONB DEFAULT '[]',
    rawg_rating     DECIMAL(3,2),
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_games_release_date ON games(release_date DESC);
CREATE INDEX idx_games_upcoming ON games(release_date ASC);
CREATE INDEX idx_games_platforms ON games USING GIN(platforms);
CREATE INDEX idx_games_genres ON games USING GIN(genres);
