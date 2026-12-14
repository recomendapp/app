import ReviewForm from '../../../../../components/screens/review/ReviewForm';
import { Icons } from '../../../../../constants/Icons';
import { CardError } from '../../../../../components/cards/CardError';
import { useAuth } from '../../../../../providers/AuthProvider';
import { getIdFromSlug } from '../../../../../utils/getIdFromSlug';
import tw from '../../../../../lib/tw';
import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, View } from 'react-native';
import { upperFirst } from 'lodash';
import { useTranslations } from 'use-intl';
import { useToast } from '../../../../../components/Toast';
import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  movieOptions,
  useMovieReviewDeleteMutation,
  useMovieReviewUpsertMutation,
  userMovieLogOptions,
} from '@libs/query-client';

const MovieReviewScreen = () => {
  const { user } = useAuth();
  const router = useRouter();
  const t = useTranslations();
  const toast = useToast();
  const { film_id } = useLocalSearchParams();
  const { id: filmId } = getIdFromSlug(film_id as string);
  // Requetes
  const { data: movie, isPending: moviePending } = useQuery(
    movieOptions({
      movieId: filmId,
    }),
  );
  const { data: log, isPending: logPending } = useQuery(
    userMovieLogOptions({
      userId: user?.id,
      movieId: movie?.id,
    }),
  );
  const loading = moviePending || (!!movie && logPending);
  // Mutations
  const { mutateAsync: upsertReview } = useMovieReviewUpsertMutation();
  const { mutateAsync: deleteReview } = useMovieReviewDeleteMutation();

  // Handlers
  const handleSave = useCallback(
    async (data: { title: string; body: string }) => {
      if (!movie) return;
      const isEditing = !!log?.review;
      await upsertReview(
        {
          path: {
            movie_id: movie.id,
          },
          body: {
            title: data.title.trim() || null,
            body: data.body,
            isSpoiler: false,
          },
        },
        {
          onSuccess: () => {
            if (isEditing && router.canGoBack()) {
              router.back();
            } else if (user) {
              router.replace({
                pathname: '/user/[username]/film/[film_id]',
                params: {
                  username: user.username,
                  film_id: movie.id,
                },
              });
            }
          },
          onError: () => {
            toast.error(upperFirst(t('common.messages.error')), {
              description: upperFirst(t('common.messages.an_error_occurred')),
            });
          },
        },
      );
    },
    [upsertReview, router, movie, toast, log, t, user],
  );
  const handleDelete = useCallback(async () => {
    if (!log?.review) return;
    Alert.alert(upperFirst(t('common.messages.are_u_sure')), undefined, [
      {
        text: upperFirst(t('common.messages.cancel')),
        style: 'cancel',
      },
      {
        text: upperFirst(t('common.messages.delete')),
        onPress: async () => {
          await deleteReview(
            {
              path: {
                movie_id: log.movieId,
              },
            },
            {
              onSuccess: () => {
                toast.success(upperFirst(t('common.messages.deleted')));
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace({
                    pathname: '/film/[film_id]',
                    params: {
                      film_id: log.movieId,
                    },
                  });
                }
              },
              onError: () => {
                toast.error(upperFirst(t('common.messages.error')), {
                  description: upperFirst(t('common.messages.an_error_occurred')),
                });
              },
            },
          );
        },
        style: 'destructive',
      },
    ]);
  }, [deleteReview, router, log, toast, t]);

  if (movie === null) {
    return <Redirect href={'..'} />;
  }
  return (
    <>
      <Stack.Screen
        options={{
          title: log?.review
            ? upperFirst(t('common.messages.edit_review'))
            : upperFirst(t('common.messages.add_review')),
        }}
      />
      {loading ? (
        <View style={tw`flex-1 items-center justify-center`}>
          <Icons.Loader />
        </View>
      ) : !movie || log === undefined ? (
        <CardError style={tw`flex-1`} />
      ) : (
        <ReviewForm
          review={log?.review}
          isWatched={!!log}
          type="movie"
          movie={movie}
          onSave={handleSave}
          onDelete={handleDelete}
        />
      )}
    </>
  );
};

export default MovieReviewScreen;
