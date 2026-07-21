import React from 'react';
import { View, TextInput, StyleSheet, TextInputProps } from 'react-native';
import { Search } from 'lucide-react-native';
import { Colors } from '../utils/theme';

export const SearchBar: React.FC<TextInputProps> = (props) => {
  return (
    <View style={styles.container}>
      <Search size={18} color={Colors.muted} style={styles.icon} />
      <TextInput
        style={styles.input}
        placeholderTextColor={Colors.muted}
        {...props}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardSecondary,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 16,
    height: 48,
  },
  icon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    color: Colors.text,
    fontSize: 15,
    fontWeight: '500',
  }
});
