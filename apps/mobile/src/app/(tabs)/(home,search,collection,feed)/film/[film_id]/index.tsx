import { Link, useLocalSearchParams } from 'expo-router';
import { lowerCase, upperFirst } from 'lodash';
import { Pressable, ScrollView, ViewProps } from 'react-native';
import tw from '../../../../../lib/tw';
import { useTheme } from '../../../../../providers/ThemeProvider';
import {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { getIdFromSlug } from '../../../../../utils/getIdFromSlug';
import { useState, useCallback, useMemo } from 'react';
import { useTranslations } from 'use-intl';
import { Text, TextProps } from '../../../../../components/ui/text';
import AnimatedStackScreen from '../../../../../components/ui/AnimatedStackScreen';
import MovieHeader from '../../../../../components/screens/film/MovieHeader';
import { useMovieHeaderMenu } from '../../../../../components/header-menus/useMovieHeaderMenu';
import MovieWidgetReviews from '../../../../../components/screens/film/MovieWidgetReviews';
import MovieWidgetPlaylists from '../../../../../components/screens/film/MovieWidgetPlaylists';
import { View } from '../../../../../components/ui/view';
import { Button } from '../../../../../components/ui/Button';
import { useAuth } from '../../../../../providers/AuthProvider';
import { FloatingBar } from '../../../../../components/ui/FloatingBar';
import AnimatedContentContainer from '../../../../../components/ui/AnimatedContentContainer';
import { Icons } from '../../../../../constants/Icons';
import YoutubePlayer from 'react-native-youtube-iframe';
import { Vimeo } from 'react-native-vimeo-iframe';
import { LegendList } from '@legendapp/list/react-native';
import MovieWidgetCast, {
  CAST_FILTERS,
} from '../../../../../components/screens/film/MovieWidgetCast';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { movieCastingInfiniteOptions, movieOptions } from '@libs/query-client';
import { Movie, MovieTrailer } from '@libs/api-js';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ButtonUserBookmark } from '../../../../../components/buttons/ButtonUserBookmark';
import { ButtonPlaylistAdd } from '../../../../../components/buttons/ButtonPlaylistAdd';
import ButtonUserRecoSend from '../../../../../components/buttons/ButtonUserRecoSend';
import ButtonUserLogMovie from '../../../../../components/buttons/movies/ButtonUserLogMovie';

const FilmScreen = () => {
  const { theme } = useTheme();
  const { film_id } = useLocalSearchParams<{ film_id: string }>();
  const { id: movieId } = getIdFromSlug(film_id);
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const t = useTranslations();

  const { data: movie, isLoading } = useQuery(
    movieOptions({
      movieId: movieId,
    }),
  );

  // Prefetch related data
  useInfiniteQuery(movieCastingInfiniteOptions({ movieId: movieId, filters: CAST_FILTERS }));

  const loading = movie === undefined || isLoading;

  // SharedValue
  const headerHeight = useSharedValue<number>(0);
  const scrollY = useSharedValue<number>(0);
  const floatingBarHeight = useSharedValue<number>(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const animatedContentContainerStyle = useAnimatedStyle(() => {
    return {
      paddingBottom: withTiming(insets.bottom + theme.spaces.md * 2 + floatingBarHeight.value, {
        duration: 300,
      }),
    };
  });

  const { onMenuPress, headerRightItems } = useMovieHeaderMenu({ movie });

  return (
    <>
      <AnimatedStackScreen
        options={{
          headerTitle: movie?.title || '',
          headerTransparent: true,
          unstable_headerRightItems: headerRightItems,
        }}
        scrollY={scrollY}
        triggerHeight={headerHeight}
        onMenuPress={movie ? onMenuPress : undefined}
      />
      <AnimatedContentContainer
        onScroll={scrollHandler}
        scrollToOverflowEnabled
        contentContainerStyle={animatedContentContainerStyle}
      >
        <MovieHeader
          movie={movie}
          loading={loading}
          scrollY={scrollY}
          triggerHeight={headerHeight}
        />
        {movie && (
          <View style={tw`flex-col gap-4`}>
            {/* DETAILS */}
            <View style={{ gap: theme.spaces.md }}>
              <View style={{ gap: theme.spaces.sm }}>
                <FilmSynopsis
                  movie={movie}
                  containerStyle={{
                    paddingLeft: insets.left + theme.spaces.horizontal,
                    paddingRight: insets.right + theme.spaces.horizontal,
                  }}
                />
                <FilmOriginalTitle
                  movie={movie}
                  style={{
                    marginLeft: insets.left + theme.spaces.horizontal,
                    marginRight: insets.right + theme.spaces.horizontal,
                  }}
                />
              </View>
              <MovieWidgetCast movieId={movie.id} />
              <Link
                href={{ pathname: '/film/[film_id]/details', params: { film_id: movie.id } }}
                asChild
              >
                <Button
                  variant="outline"
                  style={{
                    marginLeft: insets.left + theme.spaces.horizontal,
                    marginRight: insets.right + theme.spaces.horizontal,
                  }}
                >
                  {upperFirst(t('common.messages.see_more_details'))}
                </Button>
              </Link>
            </View>
            <FilmTrailers movie={movie} />
            <MovieWidgetPlaylists
              movieId={movie.id}
              url={{
                pathname: '/film/[film_id]/playlists',
                params: { film_id: movie.id },
              }}
              containerStyle={{
                paddingLeft: insets.left + theme.spaces.horizontal,
                paddingRight: insets.right + theme.spaces.horizontal,
              }}
              labelStyle={{
                paddingLeft: insets.left + theme.spaces.horizontal,
                paddingRight: insets.right + theme.spaces.horizontal,
              }}
            />
            <MovieWidgetReviews
              movie={movie}
              url={{
                pathname: '/film/[film_id]/reviews',
                params: { film_id: movie.id },
              }}
              containerStyle={{
                paddingLeft: insets.left + theme.spaces.horizontal,
                paddingRight: insets.right + theme.spaces.horizontal,
              }}
              labelStyle={{
                paddingLeft: insets.left + theme.spaces.horizontal,
                paddingRight: insets.right + theme.spaces.horizontal,
              }}
            />
          </View>
        )}
      </AnimatedContentContainer>
      {movie && user && (
        <FloatingBar height={floatingBarHeight} containerStyle={{ paddingHorizontal: 0 }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[
              tw`items-center gap-2`,
              {
                paddingHorizontal: theme.spaces.horizontal,
                paddingVertical: theme.spaces.md,
              },
            ]}
          >
            <ButtonUserLogMovie movie={movie} />
            <ButtonUserBookmark mediaId={movie.id} mediaType="movie" mediaTitle={movie.title} />
            <ButtonPlaylistAdd mediaId={movie.id} mediaType="movie" mediaTitle={movie.title} />
            <ButtonUserRecoSend mediaId={movie.id} mediaType="movie" mediaTitle={movie.title} />
          </ScrollView>
        </FloatingBar>
      )}
    </>
  );
};

const FilmSynopsis = ({
  movie,
  style,
  containerStyle,
  numberOfLines = 5,
  ...props
}: Omit<TextProps, 'children'> & { movie: Movie; containerStyle: ViewProps['style'] }) => {
  const t = useTranslations();
  const { colors } = useTheme();
  const [showFullSynopsis, setShowFullSynopsis] = useState<boolean>(false);

  const toggleSynopsis = useCallback(() => {
    setShowFullSynopsis((prev) => !prev);
  }, []);

  if (!movie.overview || movie.overview.length === 0) return null;
  return (
    <Pressable style={[containerStyle]} onPress={toggleSynopsis}>
      <Text
        style={[tw`text-sm`, { color: colors.mutedForeground }, style]}
        numberOfLines={showFullSynopsis ? undefined : numberOfLines}
        ellipsizeMode="tail"
        {...props}
      >
        <Text style={tw`text-sm font-medium`}>
          {`${upperFirst(t('common.messages.overview'))} : `}
        </Text>
        {movie.overview}
      </Text>
    </Pressable>
  );
};

const FilmOriginalTitle = ({
  movie,
  style,
  numberOfLines = 1,
  ...props
}: Omit<TextProps, 'children'> & { movie: Movie }) => {
  const t = useTranslations();
  const { colors } = useTheme();

  if (!movie.originalTitle || lowerCase(movie.originalTitle) === lowerCase(movie.title!))
    return null;

  return (
    <Text
      style={[tw`text-sm`, { color: colors.mutedForeground }, style]}
      numberOfLines={numberOfLines}
      {...props}
    >
      <Text style={tw`text-sm font-medium`}>
        {`${upperFirst(t('common.messages.original_title'))} : `}
      </Text>
      {movie.originalTitle}
    </Text>
  );
};

const FilmTrailers = ({ movie }: { movie: Movie }) => {
  const { colors, theme } = useTheme();
  const t = useTranslations();
  const insets = useSafeAreaInsets();
  // UI
  const { width } = useSafeAreaFrame();
  const playerWidth = width - theme.spaces.horizontal * 2;
  const playerHeight = (playerWidth * 9) / 16;
  // States
  const [selectedTrailer, setSelectedTrailer] = useState<MovieTrailer | null>(
    movie.trailers?.at(0) || null,
  );
  const normalizedSite = useMemo(() => selectedTrailer?.site.toLowerCase(), [selectedTrailer]);
  // Render
  const renderItem = useCallback(
    ({ item }: { item: MovieTrailer }) => {
      const label =
        item.iso6391 === movie.originalLanguage ? 'VO' : item.iso6391?.toUpperCase() || 'N/A';
      return (
        <Button
          variant={item.id === selectedTrailer?.id ? 'accent-yellow' : 'outline'}
          onPress={() => setSelectedTrailer(item)}
          style={{ borderRadius: theme.border.radius.full }}
        >
          {label}
        </Button>
      );
    },
    [selectedTrailer, movie.originalLanguage, theme],
  );
  if (!movie.trailers?.length || !selectedTrailer) return null;
  return (
    <View style={{ gap: theme.spaces.md }}>
      <View
        style={[
          tw`flex-row items-center`,
          {
            gap: theme.spaces.md,
            marginLeft: insets.left + theme.spaces.horizontal,
            marginRight: insets.right + theme.spaces.horizontal,
          },
        ]}
      >
        <Icons.PlayCircle color={colors.foreground} />
        <Text style={tw`text-lg font-medium`}>
          {upperFirst(t('common.messages.trailer', { count: 2 }))}
        </Text>
      </View>
      <View
        style={{
          marginLeft: insets.left + theme.spaces.horizontal,
          marginRight: insets.right + theme.spaces.horizontal,
        }}
      >
        {normalizedSite === 'youtube' ? (
          <YoutubePlayer height={playerHeight} videoId={selectedTrailer.key} />
        ) : normalizedSite === 'vimeo' ? (
          <Vimeo
            videoId={selectedTrailer.key}
            params={'api=1&controls=1'}
            style={{ width: '100%', aspectRatio: 16 / 9 }}
          />
        ) : (
          <View
            style={[
              tw`items-center justify-center`,
              { width: '100%', aspectRatio: 16 / 9, backgroundColor: colors.muted },
            ]}
          >
            <Text style={{ color: colors.mutedForeground }}>
              {upperFirst(t('common.messages.trailer', { count: 1 }))} not supported.
            </Text>
          </View>
        )}
      </View>
      <LegendList
        data={movie.trailers}
        extraData={selectedTrailer}
        renderItem={renderItem}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          paddingLeft: insets.left + theme.spaces.horizontal,
          paddingRight: insets.right + theme.spaces.horizontal,
          gap: theme.spaces.md,
        }}
      />
    </View>
  );
};

export default FilmScreen;
