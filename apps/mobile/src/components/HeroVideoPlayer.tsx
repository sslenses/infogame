import React, { useState } from 'react';
import { View, Image, StyleSheet, Pressable, Platform } from 'react-native';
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
        {Platform.OS === 'web' ? (
          React.createElement('iframe', {
            src: trailerUrl,
            style: { width: '100%', height: '100%', border: 'none' },
            allow: 'autoplay; encrypted-media; picture-in-picture',
            allowFullScreen: true,
          })
        ) : (
          <WebView
            source={{ uri: trailerUrl }}
            style={styles.webview}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            allowsInlineMediaPlayback={true}
            mediaPlaybackRequiresUserAction={false}
          />
        )}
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
    ...StyleSheet.absoluteFill,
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
