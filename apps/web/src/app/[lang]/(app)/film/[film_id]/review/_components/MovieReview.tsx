'use client';

import { useAuth } from '@/context/auth-context';
import { useRouter } from '@/lib/i18n/navigation';
import ReviewForm from '@/components/Review/ReviewForm';
import { Spinner } from '@libs/ui/components/spinner';
import { useCallback } from 'react';
import { useTranslations } from 'next-intl';
import { upperFirst } from 'lodash';
import { useQuery } from '@tanstack/react-query';
import { Movie } from '@libs/api-js';
import { useMovieReviewUpsertMutation, userMovieLogOptions } from '@libs/query-client';

export const MovieReview = ({ movie }: { movie: Movie }) => {
  const { user } = useAuth();
  const router = useRouter();

  const t = useTranslations();

  const {
    data: log,
    isPending,
    isError,
  } = useQuery(
    userMovieLogOptions({
      movieId: movie.id,
      userId: user?.id,
    }),
  );

  const { mutateAsync: upsertReview } = useMovieReviewUpsertMutation();

  const handleSubmit = useCallback(
    async (data: { title?: string; body: string }) => {
      await upsertReview(
        {
          path: {
            movie_id: movie.id,
          },
          body: {
            title: data.title || null,
            body: data.body,
            isSpoiler: false,
          },
        },
        {
          onSuccess: () => {
            router.push(`/@${user?.username}/film/${movie.slug || movie.id}`);
          },
          onError: (error) => {
            throw error;
          },
        },
      );
    },
    [upsertReview, router, movie],
  );

  const handleCancel = useCallback(() => {
    if (!user) return;
    router.push(`/@${user.username}/film/${movie.slug || movie.id}`);
  }, [user, router, movie]);

  if (isPending) {
    return (
      <div className="flex items-center justify-center flex-1 p-4">
        <Spinner />
      </div>
    );
  }

  if (isError) {
    return (
      <p className="p-4 text-center text-muted-foreground">
        {upperFirst(t('common.messages.an_error_occurred'))}
      </p>
    );
  }

  return (
    <div className="@container/review p-4 flex flex-col items-center">
      <ReviewForm
        review={log?.review}
        isWatched={!!log}
        type="movie"
        movie={movie}
        onSave={handleSubmit}
        onCancel={handleCancel}
      />
    </div>
  );
};
