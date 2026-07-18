import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Flame } from 'lucide-react-native';
import { Typography } from './Typography';

interface HypeScoreBadgeProps {
  score?: number;
}

export const getHypeColor = (score?: number) => {
  if (!score) return '#52525b'; // zinc-600
  if (score >= 90) return '#ef4444'; // red-500
  if (score >= 75) return '#f97316'; // orange-500
  if (score >= 60) return '#eab308'; // yellow-500
  if (score >= 40) return '#22c55e'; // green-500
  return '#3b82f6'; // blue-500
};

export const HypeScoreBadge: React.FC<HypeScoreBadgeProps> = ({ score }) => {
  const color = getHypeColor(score);
  return (
    <View style={[styles.container, { backgroundColor: color }]}>
      <Flame size={12} color="#09090b" style={styles.icon} />
      <Typography variant="hype" style={styles.text}>{score || 'N/A'}</Typography>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 12,
  },
  icon: {
    marginRight: 2,
  },
  text: {
    fontSize: 12,
  }
});
