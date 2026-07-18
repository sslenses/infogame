import React, { useState, useMemo } from 'react';
import { View, FlatList, StyleSheet, ActivityIndicator, Pressable, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link } from 'expo-router';
import { useUpcomingGames, usePlatforms, useGenres } from '../src/hooks/api';
import { GameCard } from '../src/components/GameCard';
import { SkeletonCard } from '../src/components/SkeletonCard';
import { SearchBar } from '../src/components/SearchBar';
import { FilterChips } from '../src/components/FilterChips';
import { Typography } from '../src/components/Typography';
import { OfflineBanner } from '../src/components/OfflineBanner';
import { Colors } from '../src/utils/theme';

export default function TimelineScreen() {
  const [search, setSearch] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState<string | number>();
  const [selectedGenre, setSelectedGenre] = useState<string | number>();

  const { data: platforms } = usePlatforms();
  const { data: genres } = useGenres();

  const {
    data,
    isLoading,
    isError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
    isRefetching,
  } = useUpcomingGames(
    selectedPlatform ? selectedPlatform.toString() : undefined,
    selectedGenre ? selectedGenre.toString() : undefined
  );

  const allGames = useMemo(() => {
    return data?.pages.flatMap((page) => page.data || []).filter(Boolean) || [];
  }, [data]);

  const filteredGames = useMemo(() => {
    if (!search) return allGames;
    const lowerSearch = search.toLowerCase();
    return allGames.filter((game) => game.title.toLowerCase().includes(lowerSearch));
  }, [allGames, search]);

  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  };

  const isOffline = isError; // Simplification since NetInfo is not available

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      {isOffline && <OfflineBanner />}
      <View style={styles.searchContainer}>
        <SearchBar 
          placeholder="Search games..." 
          value={search}
          onChangeText={setSearch}
        />
      </View>
      <View style={styles.filtersContainer}>
        <Typography variant="small" style={styles.filterLabel}>Platforms</Typography>
        <FilterChips
          options={platforms?.data || []}
          selectedValue={selectedPlatform}
          onSelect={setSelectedPlatform}
        />
        <Typography variant="small" style={styles.filterLabel}>Genres</Typography>
        <FilterChips
          options={genres?.data || []}
          selectedValue={selectedGenre}
          onSelect={setSelectedGenre}
        />
      </View>
    </View>
  );

  const renderEmpty = () => {
    if (isLoading) {
      return (
        <View style={styles.listContent}>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </View>
      );
    }
    return (
      <View style={styles.emptyContainer}>
        <Typography variant="h3">No games found</Typography>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <FlatList
        data={filteredGames}
        keyExtractor={(item, index) => `${item?.id ?? 'game'}-${index}`}
        renderItem={({ item }) => (
          <Link href={`/game/${item.id}`} asChild>
            <Pressable>
              <GameCard game={item} />
            </Pressable>
          </Link>
        )}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={Colors.primary}
          />
        }
        ListFooterComponent={
          isFetchingNextPage ? (
            <ActivityIndicator size="small" color={Colors.primary} style={styles.footerLoader} />
          ) : null
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerContainer: {
    backgroundColor: Colors.background,
    paddingBottom: 16,
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  filtersContainer: {
    paddingBottom: 8,
  },
  filterLabel: {
    paddingHorizontal: 16,
    color: Colors.muted,
    marginTop: 8,
  },
  listContent: {
    padding: 16,
    paddingTop: 0,
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
  },
  footerLoader: {
    paddingVertical: 16,
  }
});
