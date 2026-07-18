import React, { useState, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { Typography } from './Typography';
import { getDaysUntilRelease } from '../utils/date';
import { Colors } from '../utils/theme';

interface CountdownTimerProps {
  releaseDate?: string;
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({ releaseDate }) => {
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    if (!releaseDate) {
      setTimeLeft('TBA');
      return;
    }

    const days = getDaysUntilRelease(releaseDate);
    if (days <= 0) {
      setTimeLeft('🎮 Available Now');
      return;
    }

    const target = new Date(releaseDate).getTime();
    
    const updateTimer = () => {
      const now = new Date().getTime();
      const difference = target - now;
      
      if (difference <= 0) {
        setTimeLeft('🎮 Available Now');
        return;
      }
      
      const d = Math.floor(difference / (1000 * 60 * 60 * 24));
      const h = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const m = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
      const s = Math.floor((difference % (1000 * 60)) / 1000);
      
      setTimeLeft(`${d}D ${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [releaseDate]);

  return (
    <View style={styles.container}>
      <Typography variant="small" style={styles.text}>{timeLeft}</Typography>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  text: {
    fontWeight: '600',
    color: Colors.text,
  }
});
