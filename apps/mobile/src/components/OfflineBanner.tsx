import React from 'react';
import { View, StyleSheet } from 'react-native';
import { WifiOff } from 'lucide-react-native';
import { Typography } from './Typography';

export const OfflineBanner: React.FC = () => {
  return (
    <View style={styles.container}>
      <WifiOff size={16} color="#854d0e" style={styles.icon} />
      <Typography variant="small" style={styles.text}>
        You are offline — showing cached data
      </Typography>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fef08a', // yellow-200
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  icon: {
    marginRight: 8,
  },
  text: {
    color: '#854d0e', // yellow-800
    fontWeight: '600',
  }
});
