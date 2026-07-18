import React from 'react';
import { Text, TextProps, StyleSheet } from 'react-native';
import { Colors } from '../utils/theme';

interface TypographyProps extends TextProps {
  variant?: 'h1' | 'h2' | 'h3' | 'p' | 'small' | 'hype';
  children: React.ReactNode;
}

export const Typography: React.FC<TypographyProps> = ({ variant = 'p', style, children, ...props }) => {
  return (
    <Text style={[styles.base, styles[variant], style]} {...props}>
      {children}
    </Text>
  );
};

const styles = StyleSheet.create({
  base: {
    color: Colors.text,
  },
  h1: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  h2: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  h3: {
    fontSize: 18,
    fontWeight: '600',
  },
  p: {
    fontSize: 16,
  },
  small: {
    fontSize: 12,
    color: Colors.muted,
  },
  hype: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.background,
  },
});
