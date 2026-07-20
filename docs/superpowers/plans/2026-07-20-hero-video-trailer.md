# Hero Video Trailer Overlay Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform the Game Detail top Hero Banner into an interactive video player that plays YouTube official trailers inline when tapped.

**Architecture:** Create a reusable `HeroVideoPlayer` component using `react-native-webview`. It renders a cover image with a glassmorphism Play button overlay by default. Tapping play transitions the component to an inline YouTube Search embed player with a close/toggle button.

**Tech Stack:** React Native, Expo, `react-native-webview`, `lucide-react-native`.

## Global Constraints

- Must work seamlessly inside Expo React Native app (`apps/mobile/`).
- Use pure React Native `StyleSheet` for styling.
- Follow existing dark mode theme tokens (`Colors` from `src/utils/theme.ts`).
- Handle cases where cover image or title is missing gracefully.

---

### Task 1: Dependency Installation

**Files:**
- Modify: `apps/mobile/package.json`

**Interfaces:**
- Consumes: None
- Produces: `react-native-webview` package installed in `apps/mobile`

- [ ] **Step 1: Install `react-native-webview`**

Run:
```bash
cd /home/sidiq/Projek/infogame/apps/mobile && npx expo install react-native-webview
```
Expected: Package added to `package.json`.

- [ ] **Step 2: Commit**

```bash
git add apps/mobile/package.json apps/mobile/package-lock.json
git commit -m "build: install react-native-webview for video trailer player"
```

---

### Task 2: Create HeroVideoPlayer Component

**Files:**
- Create: `apps/mobile/src/components/HeroVideoPlayer.tsx`

**Interfaces:**
- Consumes: `lucide-react-native` (Play, X icons), `react-native-webview` (`WebView`)
- Produces: `HeroVideoPlayer` component with signature:
  `export const HeroVideoPlayer: React.FC<{ coverImageUrl?: string; title: string; height?: number }>`

- [ ] **Step 1: Write `HeroVideoPlayer.tsx`**

```tsx
import React, { useState } from 'react';
import { View, Image, StyleSheet, Pressable } from 'react-native';
import { WebView } from 'react-native-webview';
import { Play, X } from 'lucide-react-native';
import { Colors } from '../utils/theme';

interface HeroVideoPlayerProps {
  coverImageUrl?: string;
  title: string;
  height?: number;
}

export const HeroVideoPlayer: React.FC<HeroVideoPlayerProps> = ({
  coverImageUrl,
  title,
  height = 300,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);

  const trailerUrl = `https://www.youtube.com/embed?listType=search&list=${encodeURIComponent(
    title + ' official game trailer'
  )}&autoplay=1`;

  const fallbackImage = coverImageUrl || `https://picsum.photos/seed/${encodeURIComponent(title)}/600/400`;

  if (isPlaying) {
    return (
      <View style={[styles.container, { height }]}>
        <WebView
          source={{ uri: trailerUrl }}
          style={styles.webview}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          allowsInlineMediaPlayback={true}
          mediaPlaybackRequiresUserAction={false}
        />
        <Pressable
          style={styles.closeButton}
          onPress={() => setIsPlaying(false)}
          hitSlop={12}
        >
          <X size={20} color="#ffffff" />
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.container, { height }]}>
      <Image source={{ uri: fallbackImage }} style={styles.image} resizeMode="cover" />
      <View style={styles.overlay}>
        <Pressable
          style={styles.playButton}
          onPress={() => setIsPlaying(true)}
          android_ripple={{ color: 'rgba(255, 255, 255, 0.3)' }}
        >
          <Play size={32} color="#ffffff" fill="#ffffff" style={{ marginLeft: 4 }} />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: Colors.card,
    position: 'relative',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  webview: {
    flex: 1,
    backgroundColor: '#000000',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(59, 130, 246, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  closeButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 20,
  },
});
```

- [ ] **Step 2: Commit**

```bash
git add apps/mobile/src/components/HeroVideoPlayer.tsx
git commit -m "feat: add HeroVideoPlayer component for inline trailer playback"
```

---

### Task 3: Integrate HeroVideoPlayer into Game Detail Screen

**Files:**
- Modify: `apps/mobile/app/game/[id].tsx`

**Interfaces:**
- Consumes: `HeroVideoPlayer` from `src/components/HeroVideoPlayer`
- Produces: Game Detail screen with interactive video hero player

- [ ] **Step 1: Replace static hero image in `app/game/[id].tsx`**

Import `HeroVideoPlayer` and replace the static `<Image source={{ uri: game.cover_image_url }} style={styles.heroImage} />` component.

```tsx
import { HeroVideoPlayer } from '../../src/components/HeroVideoPlayer';

// In render:
<HeroVideoPlayer
  coverImageUrl={game.cover_image_url || undefined}
  title={game.title}
  height={300}
/>
```

- [ ] **Step 2: Verify TypeScript Compilation**

Run:
```bash
cd /home/sidiq/Projek/infogame/apps/mobile && npx tsc --noEmit
```
Expected: No TypeScript errors.

- [ ] **Step 3: Commit**

```bash
git add apps/mobile/app/game/\[id\].tsx
git commit -m "feat: integrate HeroVideoPlayer into game detail screen"
```
