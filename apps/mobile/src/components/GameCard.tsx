import React from 'react';
import { View, StyleSheet, Pressable, Image } from 'react-native';
import { Typography } from './Typography';
import { HypeScoreBadge } from './HypeScoreBadge';
import { CountdownTimer } from './CountdownTimer';
import { PlatformIcon } from './PlatformIcon';
import { Colors } from '../utils/theme';
import { Game } from '../hooks/api';

interface GameCardProps {
  game: Game & { hype_score?: number, summary?: string };
  onPress?: () => void;
}

export const GameCard: React.FC<GameCardProps> = ({ game, onPress }) => {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <Image source={{ uri: game.cover_url || 'https://via.placeholder.com/150' }} style={styles.cover} />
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
            {game.platforms?.slice(0, 4).map(p => (
              <PlatformIcon key={p.id} platformName={p.name} size={14} />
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
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pressed: {
    opacity: 0.8,
  },
  cover: {
    width: '100%',
    height: 180,
    backgroundColor: Colors.border,
  },
  content: {
    padding: 12,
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
  },
  summary: {
    marginBottom: 12,
  },
  meta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  platforms: {
    flexDirection: 'row',
    gap: 4,
  }
});
