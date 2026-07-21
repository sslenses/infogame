export const expandPlatforms = (platforms?: string[]): string[] => {
  if (!platforms) return [];
  const expanded: string[] = [];
  platforms.forEach(p => {
    if (p.toLowerCase() === 'pc') {
      expanded.push('Windows', 'macOS', 'Linux');
    } else {
      expanded.push(p);
    }
  });
  return Array.from(new Set(expanded));
};
