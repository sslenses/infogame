import React from 'react';
import { View, ScrollView, StyleSheet, ActivityIndicator, Image, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useGameDetail } from '../../src/hooks/api';
import { Typography } from '../../src/components/Typography';
import { HypeScoreBadge } from '../../src/components/HypeScoreBadge';
import { CountdownTimer } from '../../src/components/CountdownTimer';
import { PlatformIcon } from '../../src/components/PlatformIcon';
import { ScreenshotGallery } from '../../src/components/ScreenshotGallery';
import { Colors } from '../../src/utils/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function GameDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  
  const { data: response, isLoading } = useGameDetail(Number(id));
  const game: any = response?.data;

  if (isLoading || !game) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView bounces={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.heroContainer}>
          <Image 
            source={{ uri: game.cover_url || game.cover_image_url || 'https://via.placeholder.com/400x300' }} 
            style={styles.heroImage} 
          />
          <View style={[styles.backButtonContainer, { top: insets.top || 16 }]}>
            <Pressable 
              onPress={() => router.back()} 
              style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}
            >
              <ArrowLeft color="#fff" size={24} />
            </Pressable>
          </View>
        </View>

        <View style={styles.content}>
          <View style={styles.headerRow}>
            <Typography variant="h1" style={styles.title}>{game.title}</Typography>
            {(game.hype_score !== undefined && game.hype_score !== null) && (
              <HypeScoreBadge score={game.hype_score} />
            )}
          </View>

          <View style={styles.dateRow}>
            <Typography variant="p" style={styles.releaseDate}>
              Release: {new Date(game.release_date).toLocaleDateString()}
            </Typography>
            <CountdownTimer releaseDate={game.release_date} />
          </View>

          <View style={styles.tagsContainer}>
            {game.platforms?.map((p: any) => (
              <View key={p.id} style={styles.tag}>
                <PlatformIcon platformName={p.name} size={16} />
                <Typography variant="small" style={styles.tagText}>{p.name}</Typography>
              </View>
            ))}
          </View>

          <View style={styles.tagsContainer}>
            {game.genres?.map((g: any) => (
              <View key={g.id} style={styles.genreTag}>
                <Typography variant="small" style={styles.tagText}>{g.name}</Typography>
              </View>
            ))}
          </View>

          {game.rating !== undefined && (
            <View style={styles.ratingContainer}>
              <Typography variant="h3">RAWG Rating</Typography>
              <Typography variant="p" style={styles.ratingText}>{game.rating} / 5</Typography>
            </View>
          )}

          {(game.ai_summary || game.summary || game.description) && (
            <View style={styles.summaryCard}>
              <Typography variant="small" style={styles.summaryLabel}>✨ AI Summary</Typography>
              <Typography variant="p" style={styles.summaryText}>
                {game.ai_summary || game.summary || game.description}
              </Typography>
            </View>
          )}
        </View>

        {game.screenshots && game.screenshots.length > 0 && (
          <View style={styles.screenshotsSection}>
            <Typography variant="h3" style={styles.sectionTitle}>Screenshots</Typography>
            <ScreenshotGallery images={game.screenshots} />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  heroContainer: {
    position: 'relative',
    width: '100%',
    height: 300,
  },
  heroImage: {
    width: '100%',
    height: '100%',
    backgroundColor: Colors.border,
  },
  backButtonContainer: {
    position: 'absolute',
    left: 16,
    zIndex: 10,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonPressed: {
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  content: {
    padding: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  title: {
    flex: 1,
    marginRight: 16,
  },
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  releaseDate: {
    color: Colors.muted,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  genreTag: {
    backgroundColor: Colors.card,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tagText: {
    color: Colors.text,
  },
  ratingContainer: {
    marginTop: 16,
    marginBottom: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.card,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  ratingText: {
    fontWeight: 'bold',
    color: Colors.primary,
  },
  summaryCard: {
    marginTop: 8,
    marginBottom: 24,
    backgroundColor: 'rgba(79, 70, 229, 0.1)',
    borderLeftWidth: 4,
    borderLeftColor: '#4f46e5', // indigo
    padding: 16,
    borderRadius: 8,
  },
  summaryLabel: {
    color: '#818cf8',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  summaryText: {
    lineHeight: 24,
  },
  screenshotsSection: {
    marginTop: 8,
  },
  sectionTitle: {
    paddingHorizontal: 16,
    marginBottom: 8,
  }
});
