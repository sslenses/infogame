import React, { useState } from 'react';
import { View, Image, StyleSheet, Pressable, Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import { Play, X } from 'lucide-react-native';
import { Colors } from '../utils/theme';

interface HeroVideoPlayerProps {
  coverImageUrl?: string;
  videoUrl?: string;
  title: string;
  height?: number;
}

const getEmbedUrl = (videoUrl?: string, title?: string): { isMp4: boolean; url: string } => {
  if (videoUrl) {
    if (videoUrl.endsWith('.mp4') || videoUrl.includes('.mp4?')) {
      return { isMp4: true, url: videoUrl };
    }
    const ytMatch = videoUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
    if (ytMatch && ytMatch[1]) {
      return { isMp4: false, url: `https://www.youtube-nocookie.com/embed/${ytMatch[1]}?autoplay=1` };
    }
  }

  const lowerTitle = (title || '').toLowerCase();
  let videoId = 'QdBZY2fkU-0'; // GTA VI Official Trailer

  if (lowerTitle.includes('zelda')) videoId = 'uHGShqc8750';
  else if (lowerTitle.includes('mario')) videoId = '5kcdRBHMXA4';
  else if (lowerTitle.includes('halo')) videoId = 'PyMlV5_HRWk';
  else if (lowerTitle.includes('pubg') || lowerTitle.includes('peace') || lowerTitle.includes('和平')) videoId = 'u1FfT20iSRE';
  else if (lowerTitle.includes('cyberpunk')) videoId = 'LembwKOi1A8';
  else if (lowerTitle.includes('witcher')) videoId = 'c0i88t0Kacs';
  else if (lowerTitle.includes('gta') || lowerTitle.includes('grand theft auto')) videoId = 'QdBZY2fkU-0';

  return { isMp4: false, url: `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1` };
};

export const HeroVideoPlayer: React.FC<HeroVideoPlayerProps> = ({
  coverImageUrl,
  videoUrl,
  title,
  height = 300,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);

  const media = getEmbedUrl(videoUrl, title);
  const fallbackImage = coverImageUrl || `https://picsum.photos/seed/${encodeURIComponent(title)}/600/400`;

  if (isPlaying) {
    return (
      <View style={[styles.container, { height }]}>
        {Platform.OS === 'web' ? (
          media.isMp4 ? (
            React.createElement('video', {
              src: media.url,
              controls: true,
              autoPlay: true,
              style: { width: '100%', height: '100%', objectFit: 'cover' },
            })
          ) : (
            React.createElement('iframe', {
              src: media.url,
              style: { width: '100%', height: '100%', border: 'none' },
              allow: 'autoplay; encrypted-media; picture-in-picture',
              allowFullScreen: true,
            })
          )
        ) : (
          <WebView
            source={{ uri: media.url }}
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
