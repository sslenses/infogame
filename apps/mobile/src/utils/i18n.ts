export type Language = 'id' | 'en';

export const translations = {
  id: {
    searchPlaceholder: 'Cari game...',
    platforms: 'Platform',
    genres: 'Genre',
    all: 'Semua',
    noGamesFound: 'Game tidak ditemukan',
    tba: 'TBA',
    availableNow: '🎮 Sudah Rilis',
    daysLeft: 'Hari Lagi',
    aiSummaryTitle: '✨ Ringkasan AI',
    screenshotsTitle: '📷 Tangkapan Layar',
    back: 'Kembali',
    errorTitle: 'Terjadi Kesalahan',
    hypeScore: 'Skor Hype',
  },
  en: {
    searchPlaceholder: 'Search games...',
    platforms: 'Platforms',
    genres: 'Genres',
    all: 'All',
    noGamesFound: 'No games found',
    tba: 'TBA',
    availableNow: '🎮 Available Now',
    daysLeft: 'Days Left',
    aiSummaryTitle: '✨ AI Summary',
    screenshotsTitle: '📷 Screenshots',
    back: 'Back',
    errorTitle: 'An error occurred',
    hypeScore: 'Hype Score',
  },
};

export type TranslationKeys = keyof typeof translations.id;
