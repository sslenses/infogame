import React from 'react';
import { ScrollView, Image, StyleSheet, Dimensions, View } from 'react-native';
import { Colors } from '../utils/theme';
import { Typography } from './Typography';

interface ScreenshotGalleryProps {
  images: string[];
}

const { width } = Dimensions.get('window');
const ITEM_WIDTH = width * 0.75;

export const ScreenshotGallery: React.FC<ScreenshotGalleryProps> = ({ images }) => {
  if (!images || images.length === 0) {
    return (
      <View style={styles.empty}>
        <Typography variant="small">No screenshots available</Typography>
      </View>
    );
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={ITEM_WIDTH + 16}
      decelerationRate="fast"
      contentContainerStyle={styles.container}
    >
      {images.map((img, index) => (
        <Image key={index} source={{ uri: img }} style={styles.image} />
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    gap: 16,
    paddingVertical: 8,
  },
  image: {
    width: ITEM_WIDTH,
    height: ITEM_WIDTH * (9 / 16),
    borderRadius: 12,
    backgroundColor: Colors.border,
  },
  empty: {
    padding: 24,
    alignItems: 'center',
  }
});
