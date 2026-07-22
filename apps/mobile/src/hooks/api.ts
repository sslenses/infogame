import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';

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

export interface RatingStats {
  average_rating: number;
  total_reviews: number;
}

export interface Game {
  id: number;
  title: string;
  slug: string;
  description: string;
  release_date: string;
  cover_image_url: string;
  platforms: string[];
  genres: string[];
  rating_stats?: RatingStats;
}

export interface Review {
  id: number;
  game_id: number;
  user_name: string;
  rating: number;
  comment?: string;
  created_at: string;
}

export interface CreateReviewRequest {
  user_name: string;
  rating: number;
  comment?: string;
}

export interface PaginationResponse {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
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
      if (lastPage.pagination && lastPage.pagination.page < lastPage.pagination.total_pages) {
        return lastPage.pagination.page + 1;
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
      if (lastPage.pagination && lastPage.pagination.page < lastPage.pagination.total_pages) {
        return lastPage.pagination.page + 1;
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
    queryFn: () => fetcher<string[]>('/platforms'),
  });
};

export const useGenres = () => {
  return useQuery({
    queryKey: ['genres'],
    queryFn: () => fetcher<string[]>('/genres'),
  });
};

export const useGameReviews = (gameId?: number) => {
  return useInfiniteQuery({
    queryKey: ['game_reviews', gameId],
    queryFn: ({ pageParam = 1 }) => {
      return fetcher<Review[]>(`/games/${gameId}/reviews?page=${pageParam}&limit=10`);
    },
    enabled: !!gameId,
    getNextPageParam: (lastPage) => {
      if (lastPage.pagination && lastPage.pagination.page < lastPage.pagination.total_pages) {
        return lastPage.pagination.page + 1;
      }
      return undefined;
    },
    initialPageParam: 1,
  });
};

export const useSubmitReview = (gameId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (req: CreateReviewRequest) => {
      const response = await fetch(`${API_BASE_URL}/games/${gameId}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to submit review');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['game', gameId] });
      queryClient.invalidateQueries({ queryKey: ['game_reviews', gameId] });
    },
  });
};

