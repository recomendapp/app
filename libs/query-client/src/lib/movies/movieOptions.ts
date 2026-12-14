import {
  moviesControllerGet,
  moviesControllerGetCastingInfinite,
  MoviesControllerGetCastingInfiniteData,
  movieLogsControllerGet,
  movieLogsControllerGetFollowingAverageRating,
  MovieReviewsControllerListInfiniteData,
  movieReviewsControllerListInfinite,
  movieLogsControllerGetFollowingLogs,
  MoviePlaylistsControllerListInfiniteData,
  moviePlaylistsControllerListInfinite,
  MovieReviewsControllerListPaginatedData,
  movieReviewsControllerListPaginated,
  MoviePlaylistsControllerListPaginatedData,
  moviePlaylistsControllerListPaginated,
  MovieImagesControllerListPaginatedData,
  movieImagesControllerListPaginated,
  MovieImagesControllerListInfiniteData,
  movieImagesControllerListInfinite,
} from '@libs/api-js';
import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import { movieKeys } from './movieKeys';

export const movieOptions = ({ movieId }: { movieId?: number }) => {
  return queryOptions({
    queryKey: movieKeys.details({ movieId: movieId! }),
    queryFn: async () => {
      if (!movieId) throw new Error('Movie ID is required');
      const { data, error } = await moviesControllerGet({
        path: {
          movie_id: movieId,
        },
      });
      if (error) throw error;
      if (data === undefined) throw new Error('No data');
      return data;
    },
    enabled: !!movieId,
  });
};

/* --------------------------------- Casting -------------------------------- */
export const movieCastingInfiniteOptions = ({
  movieId,
  filters,
}: {
  movieId?: number;
  filters?: Omit<NonNullable<MoviesControllerGetCastingInfiniteData['query']>, 'cursor'>;
}) => {
  return infiniteQueryOptions({
    queryKey: movieKeys.casting({
      movieId: movieId!,
      mode: 'infinite',
      filters: filters,
    }),
    queryFn: async ({ pageParam }) => {
      if (!movieId) throw new Error('Movie ID is required');
      const { data, error } = await moviesControllerGetCastingInfinite({
        path: {
          movie_id: movieId,
        },
        query: {
          ...filters,
          cursor: pageParam,
        },
      });
      if (error) throw error;
      if (data === undefined) throw new Error('No data');
      return data;
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => {
      return lastPage.meta.next_cursor || undefined;
    },
    enabled: !!movieId,
    staleTime: 1000 * 60 * 60 * 24, // 24 hours
  });
};

/* --------------------------------- Reviews -------------------------------- */
export const movieReviewsPaginatedOptions = ({
  movieId,
  filters,
}: {
  movieId: number;
  filters?: NonNullable<MovieReviewsControllerListPaginatedData['query']>;
}) => {
  return queryOptions({
    queryKey: movieKeys.reviews({
      movieId: movieId,
      mode: 'paginated',
      filters: filters,
    }),
    queryFn: async () => {
      if (!movieId) throw new Error('Movie ID is required');
      const { data, error } = await movieReviewsControllerListPaginated({
        path: {
          movie_id: movieId,
        },
        query: filters,
      });
      if (error) throw error;
      if (data === undefined) throw new Error('No data');
      return data;
    },
    enabled: !!movieId,
    staleTime: 1000 * 60 * 60, // 1 hour
  });
};
export const movieReviewsInfiniteOptions = ({
  movieId,
  filters,
}: {
  movieId: number;
  filters?: Omit<NonNullable<MovieReviewsControllerListInfiniteData['query']>, 'cursor'>;
}) => {
  return infiniteQueryOptions({
    queryKey: movieKeys.reviews({
      movieId: movieId,
      mode: 'infinite',
      filters: filters,
    }),
    queryFn: async ({ pageParam }) => {
      if (!movieId) throw new Error('Movie ID is required');
      const { data, error } = await movieReviewsControllerListInfinite({
        path: {
          movie_id: movieId,
        },
        query: {
          ...filters,
          cursor: pageParam,
        },
      });
      if (error) throw error;
      if (data === undefined) throw new Error('No data');
      return data;
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => {
      return lastPage.meta.next_cursor || undefined;
    },
    enabled: !!movieId,
    staleTime: 1000 * 60 * 60, // 1 hour
  });
};

/* -------------------------------- Playlists ------------------------------- */
export const moviePlaylistsPaginatedOptions = ({
  movieId,
  filters,
}: {
  movieId: number;
  filters?: NonNullable<MoviePlaylistsControllerListPaginatedData['query']>;
}) => {
  return queryOptions({
    queryKey: movieKeys.playlists({
      movieId: movieId,
      mode: 'paginated',
      filters: filters,
    }),
    queryFn: async () => {
      if (!movieId) throw new Error('Movie ID is required');
      const { data, error } = await moviePlaylistsControllerListPaginated({
        path: {
          movie_id: movieId,
        },
        query: filters,
      });
      if (error) throw error;
      if (data === undefined) throw new Error('No data');
      return data;
    },
    enabled: !!movieId,
    staleTime: 1000 * 60 * 60, // 1 hour
  });
};
export const moviePlaylistsInfiniteOptions = ({
  movieId,
  filters,
}: {
  movieId: number;
  filters?: Omit<NonNullable<MoviePlaylistsControllerListInfiniteData['query']>, 'cursor'>;
}) => {
  return infiniteQueryOptions({
    queryKey: movieKeys.playlists({
      movieId: movieId,
      mode: 'infinite',
      filters: filters,
    }),
    queryFn: async ({ pageParam }) => {
      if (!movieId) throw new Error('Movie ID is required');
      const { data, error } = await moviePlaylistsControllerListInfinite({
        path: {
          movie_id: movieId,
        },
        query: {
          ...filters,
          cursor: pageParam,
        },
      });
      if (error) throw error;
      if (data === undefined) throw new Error('No data');
      return data;
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => {
      return lastPage.meta.next_cursor || undefined;
    },
    enabled: !!movieId,
    staleTime: 1000 * 60 * 60, // 1 hour
  });
};

/* ---------------------------------- Logs ---------------------------------- */
export const movieLogOptions = ({ userId, movieId }: { userId?: string; movieId?: number }) => {
  return queryOptions({
    queryKey: movieKeys.log({ movieId: movieId! }),
    queryFn: async () => {
      if (!movieId) throw new Error('Movie ID is required');
      const { data, error } = await movieLogsControllerGet({
        path: {
          movie_id: movieId,
        },
      });
      if (error) throw error;
      if (data === undefined) throw new Error('No data');
      return data;
    },
    enabled: !!userId && !!movieId,
  });
};

export const movieFollowingLogsOptions = ({
  userId,
  movieId,
}: {
  userId?: string;
  movieId?: number;
}) => {
  return queryOptions({
    queryKey: movieKeys.followingLogs({ movieId: movieId! }),
    queryFn: async () => {
      if (!movieId) throw new Error('Movie ID is required');
      const { data, error } = await movieLogsControllerGetFollowingLogs({
        path: {
          movie_id: movieId,
        },
      });
      if (error) throw error;
      if (data === undefined) throw new Error('No data');
      return data;
    },
    enabled: !!userId && !!movieId,
  });
};

export const movieFollowingAverageRatingOptions = ({
  userId,
  movieId,
}: {
  userId?: string;
  movieId?: number;
}) => {
  return queryOptions({
    queryKey: movieKeys.followingAverageRating({ movieId: movieId! }),
    queryFn: async () => {
      if (!movieId) throw new Error('Movie ID is required');
      const { data, error } = await movieLogsControllerGetFollowingAverageRating({
        path: {
          movie_id: movieId,
        },
      });
      if (error) throw error;
      if (data === undefined) throw new Error('No data');
      return data;
    },
    enabled: !!userId && !!movieId,
  });
};

/* --------------------------------- Images --------------------------------- */
export const movieImagesPaginatedOptions = ({
  movieId,
  filters,
}: {
  movieId?: number;
  filters?: NonNullable<MovieImagesControllerListPaginatedData['query']>;
}) => {
  return queryOptions({
    queryKey: movieKeys.images({
      movieId: movieId!,
      mode: 'paginated',
      filters: filters,
    }),
    queryFn: async () => {
      if (!movieId) throw new Error('Movie ID is required');
      const { data, error } = await movieImagesControllerListPaginated({
        path: {
          movie_id: movieId,
        },
        query: filters,
      });
      if (error) throw error;
      if (data === undefined) throw new Error('No data');
      return data;
    },
    enabled: !!movieId,
    staleTime: 1000 * 60 * 60, // 1 hour
  });
};

export const movieImagesInfiniteOptions = ({
  movieId,
  filters,
}: {
  movieId?: number;
  filters?: Omit<NonNullable<MovieImagesControllerListInfiniteData['query']>, 'cursor'>;
}) => {
  return infiniteQueryOptions({
    queryKey: movieKeys.images({
      movieId: movieId!,
      mode: 'infinite',
      filters: filters,
    }),
    queryFn: async ({ pageParam }) => {
      if (!movieId) throw new Error('Movie ID is required');
      const { data, error } = await movieImagesControllerListInfinite({
        path: {
          movie_id: movieId,
        },
        query: {
          ...filters,
          cursor: pageParam,
        },
      });
      if (error) throw error;
      if (data === undefined) throw new Error('No data');
      return data;
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => {
      return lastPage.meta.next_cursor || undefined;
    },
    enabled: !!movieId,
    staleTime: 1000 * 60 * 60, // 1 hour
  });
};
