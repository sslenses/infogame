# Multi-Language Support (ID & EN) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Provide full multi-language support (Indonesian `id` and English `en`) for all mobile app UI text, with persistent language selection in storage and a sticky header toggle button.

**Architecture:** A lightweight React Context (`LanguageContext`) managing language state backed by local storage (`AsyncStorage`/`localStorage`). Component strings access translations via a custom `useLanguage()` hook backed by a typed translation dictionary (`i18n.ts`).

**Tech Stack:** React Native, Expo, React Context API, `@react-native-async-storage/async-storage`, TypeScript.

## Global Constraints

- Must work on both Mobile (iOS/Android) and Web targets.
- Default language is Bahasa Indonesia (`id`).
- Persistent storage must fall back to `localStorage` on Web if `AsyncStorage` is unavailable.
- Follow existing dark mode theme tokens (`Colors` from `src/utils/theme.ts`).

---

### Task 1: Install Storage & Create i18n Translation System

**Files:**
- Modify: `apps/mobile/package.json`
- Create: `apps/mobile/src/utils/i18n.ts`
- Create: `apps/mobile/src/context/LanguageContext.tsx`

**Interfaces:**
- Consumes: `@react-native-async-storage/async-storage`
- Produces: `LanguageContext`, `LanguageProvider`, `useLanguage` hook, and `translations` dictionary

- [ ] **Step 1: Install `@react-native-async-storage/async-storage`**

```bash
cd /home/sidiq/Projek/infogame/apps/mobile && npx expo install @react-native-async-storage/async-storage
```

- [ ] **Step 2: Create `src/utils/i18n.ts`**

```typescript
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
```

- [ ] **Step 3: Create `src/context/LanguageContext.tsx`**

```tsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Language, translations, TranslationKeys } from '../utils/i18n';

const LANGUAGE_KEY = '@gamepulse_language';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: TranslationKeys) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>('id');

  useEffect(() => {
    const loadSavedLanguage = async () => {
      try {
        let saved: string | null = null;
        if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
          saved = window.localStorage.getItem(LANGUAGE_KEY);
        } else {
          saved = await AsyncStorage.getItem(LANGUAGE_KEY);
        }
        if (saved === 'id' || saved === 'en') {
          setLanguageState(saved);
        }
      } catch (err) {
        console.warn('Failed to load saved language preference', err);
      }
    };
    loadSavedLanguage();
  }, []);

  const setLanguage = async (newLang: Language) => {
    setLanguageState(newLang);
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(LANGUAGE_KEY, newLang);
      } else {
        await AsyncStorage.setItem(LANGUAGE_KEY, newLang);
      }
    } catch (err) {
      console.warn('Failed to save language preference', err);
    }
  };

  const t = (key: TranslationKeys): string => {
    return translations[language][key] || translations.id[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
```

- [ ] **Step 4: Verify Compilation**

```bash
cd /home/sidiq/Projek/infogame/apps/mobile && npx tsc --noEmit
```

- [ ] **Step 5: Commit**

```bash
git add apps/mobile/package.json apps/mobile/package-lock.json apps/mobile/src/utils/i18n.ts apps/mobile/src/context/LanguageContext.tsx
git commit -m "feat: add i18n translation dictionary and LanguageContext provider"
```

---

### Task 2: Create LanguageToggle Component & Wrap Layout

**Files:**
- Create: `apps/mobile/src/components/LanguageToggle.tsx`
- Modify: `apps/mobile/app/_layout.tsx`

**Interfaces:**
- Consumes: `useLanguage` from `src/context/LanguageContext`
- Produces: `<LanguageToggle />` component and root `<LanguageProvider>` wrapper

- [ ] **Step 1: Create `src/components/LanguageToggle.tsx`**

```tsx
import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Typography } from './Typography';
import { useLanguage } from '../context/LanguageContext';
import { Colors } from '../utils/theme';

export const LanguageToggle: React.FC = () => {
  const { language, setLanguage } = useLanguage();

  return (
    <View style={styles.container}>
      <Pressable
        style={[styles.button, language === 'id' && styles.activeButton]}
        onPress={() => setLanguage('id')}
      >
        <Typography
          variant="small"
          style={language === 'id' ? styles.activeText : styles.text}
        >
          🇮🇩 ID
        </Typography>
      </Pressable>
      <Pressable
        style={[styles.button, language === 'en' && styles.activeButton]}
        onPress={() => setLanguage('en')}
      >
        <Typography
          variant="small"
          style={language === 'en' ? styles.activeText : styles.text}
        >
          🇬🇧 EN
        </Typography>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 2,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  button: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
  },
  activeButton: {
    backgroundColor: Colors.primary,
  },
  text: {
    color: Colors.muted,
    fontWeight: '500',
    fontSize: 12,
  },
  activeText: {
    color: Colors.text,
    fontWeight: 'bold',
    fontSize: 12,
  },
});
```

- [ ] **Step 2: Wrap Root Layout `app/_layout.tsx`**

```tsx
import { LanguageProvider } from '../src/context/LanguageContext';

// Wrap Stack inside LanguageProvider:
export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: Colors.background },
          }}
        />
      </LanguageProvider>
    </QueryClientProvider>
  );
}
```

- [ ] **Step 3: Verify Compilation**

```bash
cd /home/sidiq/Projek/infogame/apps/mobile && npx tsc --noEmit
```

- [ ] **Step 4: Commit**

```bash
git add apps/mobile/src/components/LanguageToggle.tsx apps/mobile/app/_layout.tsx
git commit -m "feat: add LanguageToggle component and wrap root layout with LanguageProvider"
```

---

### Task 3: Localize Home Timeline & Game Detail Screens

**Files:**
- Modify: `apps/mobile/app/index.tsx`
- Modify: `apps/mobile/src/components/CountdownTimer.tsx`
- Modify: `apps/mobile/src/components/FilterChips.tsx`
- Modify: `apps/mobile/app/game/[id].tsx`

**Interfaces:**
- Consumes: `useLanguage` from `src/context/LanguageContext`
- Produces: Multi-language UI rendering across Home Timeline, Countdown, and Game Detail screens

- [ ] **Step 1: Localize `app/index.tsx` & Add LanguageToggle to Header**

Import `LanguageToggle` and `useLanguage`.
Replace static strings with `t('searchPlaceholder')`, `t('platforms')`, `t('genres')`, `t('all')`, `t('noGamesFound')`.
Place `<LanguageToggle />` in top search header row next to SearchBar.

- [ ] **Step 2: Localize `src/components/CountdownTimer.tsx`**

Use `t('tba')`, `t('availableNow')`, `t('daysLeft')`.

- [ ] **Step 3: Localize `src/components/FilterChips.tsx`**

Use `t('all')` for default option when `showAll` is true.

- [ ] **Step 4: Localize `app/game/[id].tsx`**

Use `t('aiSummaryTitle')` and `t('screenshotsTitle')`.

- [ ] **Step 5: Run TypeScript Build & Verify**

```bash
cd /home/sidiq/Projek/infogame/apps/mobile && npx tsc --noEmit
```
Expected: 0 errors.

- [ ] **Step 6: Commit**

```bash
git add apps/mobile/app/index.tsx apps/mobile/src/components/CountdownTimer.tsx apps/mobile/src/components/FilterChips.tsx apps/mobile/app/game/\[id\].tsx
git commit -m "feat: localize Home Timeline, Countdown, and Game Detail UI strings"
```
