import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Star } from 'lucide-react-native';

interface StarRatingProps {
  rating: number;
  maxStars?: number;
  size?: number;
  interactive?: boolean;
  onRatingChange?: (rating: number) => void;
}

export const StarRating: React.FC<StarRatingProps> = ({
  rating,
  maxStars = 5,
  size = 18,
  interactive = false,
  onRatingChange,
}) => {
  const stars = Array.from({ length: maxStars }, (_, i) => i + 1);

  return (
    <View style={styles.container}>
      {stars.map((star) => {
        const filled = star <= Math.round(rating);
        const color = filled ? '#f59e0b' : '#3f3f46';

        if (interactive) {
          return (
            <Pressable
              key={star}
              onPress={() => onRatingChange && onRatingChange(star)}
              hitSlop={8}
            >
              <Star size={size} color={color} fill={filled ? color : 'transparent'} />
            </Pressable>
          );
        }

        return (
          <Star key={star} size={size} color={color} fill={filled ? color : 'transparent'} />
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
