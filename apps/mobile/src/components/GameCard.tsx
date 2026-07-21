import React from 'react';
import { View, StyleSheet, Pressable, Image } from 'react-native';
import { Typography } from './Typography';
import { HypeScoreBadge } from './HypeScoreBadge';
import { CountdownTimer } from './CountdownTimer';
import { PlatformIcon } from './PlatformIcon';
import { Colors } from '../utils/theme';
import { expandPlatforms } from '../utils/platforms';
import { Game } from '../hooks/api';

interface GameCardProps {
  game: Game & { hype_score?: number, summary?: string };
  onPress?: () => void;
}

export const GameCard: React.FC<GameCardProps> = ({ game, onPress }) => {
  const platforms = expandPlatforms(game.platforms);
  
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <Image source={{ uri: game.cover_image_url || 'https://via.placeholder.com/150' }} style={styles.cover} />
      <View style={styles.content}>
        <View style={styles.header}>
          <Typography variant="h3" numberOfLines={1} style={styles.title}>{game.title}</Typography>
          <HypeScoreBadge score={game.hype_score} />
        </View>
        
        {game.summary && (
          <Typography variant="small" numberOfLines={2} style={styles.summary}>{game.summary}</Typography>
        )}
        
        <View style={styles.meta}>
          <View style={styles.platforms}>
            {platforms.slice(0, 4).map((p, idx) => (
              <PlatformIcon key={`${p}-${idx}`} platformName={p} size={14} />
            ))}
          </View>
          <CountdownTimer releaseDate={game.release_date} />
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  cover: {
    width: '100%',
    height: 180,
    borderRadius: 14,
    backgroundColor: Colors.cardSecondary,
  },
  content: {
    paddingTop: 12,
    paddingHorizontal: 4,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    flex: 1,
    marginRight: 8,
    fontSize: 18,
    fontWeight: '700',
  },
  summary: {
    marginBottom: 12,
    color: Colors.muted,
  },
  meta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  platforms: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  }
});
