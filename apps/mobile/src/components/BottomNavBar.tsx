import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { Home, Compass, Plus, BarChart2, Settings } from 'lucide-react-native';
import { Colors } from '../utils/theme';

interface BottomNavBarProps {
  activeTab?: string;
  onTabPress?: (tab: string) => void;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeTab = 'home',
  onTabPress,
}) => {
  return (
    <View style={styles.floatingWrapper} pointerEvents="box-none">
      <View style={styles.container}>
        <Pressable
          style={styles.tabButton}
          onPress={() => onTabPress && onTabPress('home')}
        >
          <Home
            size={22}
            color={activeTab === 'home' ? Colors.text : Colors.muted}
          />
        </Pressable>

        <Pressable
          style={styles.tabButton}
          onPress={() => onTabPress && onTabPress('explore')}
        >
          <Compass
            size={22}
            color={activeTab === 'explore' ? Colors.text : Colors.muted}
          />
        </Pressable>

        <Pressable
          style={styles.centerFab}
          onPress={() => onTabPress && onTabPress('action')}
          android_ripple={{ color: 'rgba(255,255,255,0.3)' }}
        >
          <Plus size={24} color="#ffffff" strokeWidth={3} />
        </Pressable>

        <Pressable
          style={styles.tabButton}
          onPress={() => onTabPress && onTabPress('stats')}
        >
          <BarChart2
            size={22}
            color={activeTab === 'stats' ? Colors.text : Colors.muted}
          />
        </Pressable>

        <Pressable
          style={styles.tabButton}
          onPress={() => onTabPress && onTabPress('settings')}
        >
          <Settings
            size={22}
            color={activeTab === 'settings' ? Colors.text : Colors.muted}
          />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  floatingWrapper: {
    position: 'absolute',
    bottom: 24,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 100,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#161619',
    borderRadius: 36,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#242429',
    width: '88%',
    maxWidth: 380,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 12,
  },
  tabButton: {
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerFab: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
});
