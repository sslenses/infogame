import React from 'react';
import { Monitor, Gamepad2, Box } from 'lucide-react-native';
import { Colors } from '../utils/theme';

interface PlatformIconProps {
  platformName: string;
  size?: number;
  color?: string;
}

export const PlatformIcon: React.FC<PlatformIconProps> = ({ platformName, size = 16, color = Colors.muted }) => {
  const name = platformName.toLowerCase();
  if (name.includes('pc') || name.includes('windows')) {
    return <Monitor size={size} color={color} />;
  }
  if (name.includes('xbox')) {
    return <Box size={size} color={color} />; // using Box as a generic since Xbox isn't always available
  }
  if (name.includes('playstation') || name.includes('nintendo') || name.includes('switch')) {
    return <Gamepad2 size={size} color={color} />;
  }
  return <Gamepad2 size={size} color={color} />;
};
