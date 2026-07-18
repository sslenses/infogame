import React from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { Colors } from '../utils/theme';

export const SkeletonCard: React.FC = () => {
  const pulseAnim = React.useRef(new Animated.Value(0.5)).current;

  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.5,
          duration: 1000,
          useNativeDriver: true,
        })
      ])
    ).start();
  }, [pulseAnim]);

  return (
    <Animated.View style={[styles.card, { opacity: pulseAnim }]}>
      <View style={styles.cover} />
      <View style={styles.content}>
        <View style={styles.title} />
        <View style={styles.meta} />
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cover: {
    width: '100%',
    height: 180,
    backgroundColor: Colors.border,
  },
  content: {
    padding: 12,
  },
  title: {
    height: 20,
    width: '60%',
    backgroundColor: Colors.border,
    borderRadius: 4,
    marginBottom: 12,
  },
  meta: {
    height: 16,
    width: '40%',
    backgroundColor: Colors.border,
    borderRadius: 4,
  }
});
