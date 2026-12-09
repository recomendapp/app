import { useAuth } from '../../../providers/AuthProvider';
import { useTheme } from '../../../providers/ThemeProvider';
import { Stack } from 'expo-router';
import { upperFirst } from 'lodash';
import { useTranslations } from 'use-intl';
import { useMemo } from 'react';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { isAndroid } from '../../../platform/detection';

export const unstable_settings = {
  // One anchor per segment of the shared route. The former value also branched on `user`,
  // which `Stack.Protected` below now decides on its own: an unauthenticated visitor never
  // gets `feed` or `collection/(tabs)` registered, so there is nothing to anchor to.
  anchor: 'index',
  search: { anchor: 'search' },
  collection: { anchor: 'collection/(tabs)' },
  feed: { anchor: 'feed' },
};

const AppLayout = ({ segment }: { segment: string }) => {
  const { defaultScreenOptions } = useTheme();
  const t = useTranslations();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const tabScreenInsets = useMemo(() => ({ ...insets, bottom: 0 }), [insets]);
  const stack = (
    <Stack screenOptions={defaultScreenOptions}>
      <Stack.Protected guard={!!user}>
        <Stack.Screen
          name="feed"
          options={{ headerTitle: upperFirst(t('common.messages.feed')) }}
        />
      </Stack.Protected>
      {/* COLLECTION */}
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="collection/(tabs)" />
        <Stack.Screen
          name="collection/bookmarks"
          options={{ headerTitle: upperFirst(t('common.messages.for_later')) }}
        />
        <Stack.Screen
          name="collection/my-recos"
          options={{ headerTitle: upperFirst(t('common.messages.my_recos')) }}
        />
      </Stack.Protected>
      {/* MOVIES */}
      <Stack.Screen
        name="film/[film_id]/details"
        options={{ headerTitle: upperFirst(t('common.messages.detail', { count: 2 })) }}
      />
      <Stack.Screen
        name="film/[film_id]/reviews"
        options={{ headerTitle: upperFirst(t('common.messages.review', { count: 2 })) }}
      />
      <Stack.Screen
        name="film/[film_id]/playlists"
        options={{ headerTitle: upperFirst(t('common.messages.playlist', { count: 2 })) }}
      />
      <Stack.Protected guard={!!user}>
        <Stack.Screen
          name="film/[film_id]/review"
          options={{ title: upperFirst(t('common.messages.new_review')) }}
        />
      </Stack.Protected>
      {/* TV SERIES */}
      <Stack.Screen
        name="tv-series/[tv_series_id]/details"
        options={{ headerTitle: upperFirst(t('common.messages.detail', { count: 2 })) }}
      />
      <Stack.Screen
        name="tv-series/[tv_series_id]/reviews"
        options={{ headerTitle: upperFirst(t('common.messages.review', { count: 2 })) }}
      />
      <Stack.Screen
        name="tv-series/[tv_series_id]/playlists"
        options={{ headerTitle: upperFirst(t('common.messages.playlist', { count: 2 })) }}
      />
      <Stack.Protected guard={!!user}>
        <Stack.Screen
          name="tv-series/[tv_series_id]/review"
          options={{ title: upperFirst(t('common.messages.new_review')) }}
        />
      </Stack.Protected>
    </Stack>
  );
  // On Android, native tabs already pad each tab's content for the tab bar and the system
  // navigation bar (expo-router wraps it in a bottom SafeAreaView): adding the window's bottom
  // inset again leaves a gap above the tab bar.
  if (!isAndroid) return stack;
  return (
    <SafeAreaInsetsContext.Provider value={tabScreenInsets}>{stack}</SafeAreaInsetsContext.Provider>
  );
};

export default AppLayout;
