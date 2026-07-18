import { useQuery, useInfiniteQuery } from '@tanstack/react-query';

const API_BASE_URL = 'http://localhost:8080/api/v1';

export interface Platform {
  id: number;
  name: string;
  slug: string;
}

export interface Genre {
  id: number;
  name: string;
  slug: string;
}

export interface Game {
  id: number;
  title: string;
  slug: string;
  description: string;
  release_date: string;
  cover_url: string;
  platforms: Platform[];
  genres: Genre[];
}

export interface PaginationResponse {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
}

export interface APIResponse<T> {
  status: string;
  data: T;
  pagination?: PaginationResponse;
}

const fetcher = async <T>(endpoint: string): Promise<APIResponse<T>> => {
  const response = await fetch(`${API_BASE_URL}${endpoint}`);
  if (!response.ok) {
    throw new Error('Network response was not ok');
  }
  return response.json();
};

export const useGames = (platform?: string, genre?: string, search?: string) => {
  return useInfiniteQuery({
    queryKey: ['games', { platform, genre, search }],
    queryFn: ({ pageParam = 1 }) => {
      const params = new URLSearchParams({ page: pageParam.toString() });
      if (platform) params.append('platform', platform);
      if (genre) params.append('genre', genre);
      if (search) params.append('search', search);
      return fetcher<Game[]>(`/games?${params.toString()}`);
    },
    getNextPageParam: (lastPage) => {
      if (lastPage.pagination && lastPage.pagination.has_next) {
        return lastPage.pagination.current_page + 1;
      }
      return undefined;
    },
    initialPageParam: 1,
  });
};

export const useUpcomingGames = (platform?: string, genre?: string, search?: string) => {
  return useInfiniteQuery({
    queryKey: ['upcoming_games', { platform, genre, search }],
    queryFn: ({ pageParam = 1 }) => {
      const params = new URLSearchParams({ page: pageParam.toString() });
      if (platform) params.append('platform', platform);
      if (genre) params.append('genre', genre);
      if (search) params.append('search', search);
      return fetcher<Game[]>(`/games/upcoming?${params.toString()}`);
    },
    getNextPageParam: (lastPage) => {
      if (lastPage.pagination && lastPage.pagination.has_next) {
        return lastPage.pagination.current_page + 1;
      }
      return undefined;
    },
    initialPageParam: 1,
  });
};

export const useGameDetail = (id?: number) => {
  return useQuery({
    queryKey: ['game', id],
    queryFn: () => fetcher<Game>(`/games/${id}`),
    enabled: !!id,
  });
};

export const usePlatforms = () => {
  return useQuery({
    queryKey: ['platforms'],
    queryFn: () => fetcher<Platform[]>('/platforms'),
  });
};

export const useGenres = () => {
  return useQuery({
    queryKey: ['genres'],
    queryFn: () => fetcher<Genre[]>('/genres'),
  });
};
