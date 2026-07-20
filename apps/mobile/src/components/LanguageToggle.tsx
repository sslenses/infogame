import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Typography } from './Typography';
import { useLanguage } from '../context/LanguageContext';
import { Colors } from '../utils/theme';

export const LanguageToggle: React.FC = () => {
  const { language, setLanguage } = useLanguage();

  return (
    <View style={styles.container}>
      <Pressable
        style={[styles.button, language === 'id' && styles.activeButton]}
        onPress={() => setLanguage('id')}
      >
        <Typography
          variant="small"
          style={language === 'id' ? styles.activeText : styles.text}
        >
          🇮🇩 ID
        </Typography>
      </Pressable>
      <Pressable
        style={[styles.button, language === 'en' && styles.activeButton]}
        onPress={() => setLanguage('en')}
      >
        <Typography
          variant="small"
          style={language === 'en' ? styles.activeText : styles.text}
        >
          🇬🇧 EN
        </Typography>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 2,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  button: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
  },
  activeButton: {
    backgroundColor: Colors.primary,
  },
  text: {
    color: Colors.muted,
    fontWeight: '500',
    fontSize: 12,
  },
  activeText: {
    color: Colors.text,
    fontWeight: 'bold',
    fontSize: 12,
  },
});
