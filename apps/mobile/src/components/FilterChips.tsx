import React from 'react';
import { ScrollView, Pressable, StyleSheet } from 'react-native';
import { Typography } from './Typography';
import { Colors } from '../utils/theme';
import { useLanguage } from '../context/LanguageContext';

interface FilterOption {
  id: string | number;
  name: string;
}

interface FilterChipsProps {
  options: FilterOption[];
  selectedValue?: string | number;
  onSelect: (value: string | number | undefined) => void;
  showAll?: boolean;
}

export const FilterChips: React.FC<FilterChipsProps> = ({ 
  options, 
  selectedValue, 
  onSelect,
  showAll = true 
}) => {
  const { t } = useLanguage();

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.container}>
      {showAll && (
        <Pressable 
          style={[styles.chip, selectedValue === undefined && styles.chipSelected]}
          onPress={() => onSelect(undefined)}
        >
          <Typography 
            variant="small" 
            style={selectedValue === undefined ? styles.textSelected : styles.text}
          >
            {t('all')}
          </Typography>
        </Pressable>
      )}
      {options.map(opt => (
        <Pressable 
          key={opt.id}
          style={[styles.chip, selectedValue === opt.id && styles.chipSelected]}
          onPress={() => onSelect(opt.id)}
        >
          <Typography 
            variant="small" 
            style={selectedValue === opt.id ? styles.textSelected : styles.text}
          >
            {opt.name}
          </Typography>
        </Pressable>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    gap: 8,
    paddingVertical: 10,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.cardSecondary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  text: {
    color: Colors.muted,
    fontWeight: '500',
    fontSize: 13,
  },
  textSelected: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  }
});
