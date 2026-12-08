// Sentry
import '../logger/sentry/setup';
import * as Sentry from '@sentry/react-native';
// API
import '../lib/api/init';

import { useRef, useState } from 'react';
import { setAndroidNavigationBar } from '../lib/android-navigation-bar';
import { Providers } from '../providers/Providers';
import StatusBar from '../components/StatusBar';
import { useIsomorphicLayoutEffect } from '../hooks/useIsomorphicLayoutEffect';
import { configureReanimatedLogger, ReanimatedLogLevel } from 'react-native-reanimated';
import { Stack } from 'expo-router';
import { sheetSafeAreaLayout } from '../lib/navigation/sheet-safe-area-layout';
import { enableFreeze, enableScreens } from 'react-native-screens';
import { useTheme } from '../providers/ThemeProvider';
import { useAuth } from '../providers/AuthProvider';
import { useGuard } from '../providers/GuardProvider';
import { useAppNudges } from '../hooks/nudges/useAppNudges';
import { useHomeWidgetsSync } from '../hooks/useHomeWidgetsSync';
import { upperFirst } from 'lodash';
import { useTranslations } from 'use-intl';
import { Platform } from 'react-native';
import { osName } from 'expo-device';

export const unstable_settings = {
  anchor: '(tabs)',
};

export { ErrorBoundary } from '../providers/ErrorBoundaryProvider';

enableScreens(true);
enableFreeze(true);

configureReanimatedLogger({
  level: ReanimatedLogLevel.warn,
  strict: false,
});

const RootLayoutNav = () => {
  const t = useTranslations();
  const { user } = useAuth();
  const { activeGuard, activeRoute } = useGuard();
  const { theme, defaultScreenOptions, isLiquidGlassAvailable } = useTheme();
  useHomeWidgetsSync();
  useAppNudges();
  // Where a reader goes when the block they are in stops being registered: the
  // guard that holds the app now, since releasing one can hand straight over
  // to the next, and home when none of them does. A block never reads this
  // while it is the active one, so the two cases cannot cross.
  const guardRedirect = activeRoute ?? '/';
  return (
    <Stack screenOptions={defaultScreenOptions} screenLayout={sheetSafeAreaLayout}>
      {/* GUARD DESTINATIONS - `activeRoute` below is what sends a reader to
          one of these, never a push: a push would land the screen on top of
          whatever is on screen, and dismissing a modal from under a presented
          one is what react-native-screens refuses outright. The ones a reader
          has no business reaching on their own are registered only while their
          guard holds the app. */}
      <Stack.Protected guard={activeGuard === 'version'} redirectTo={guardRedirect}>
        <Stack.Screen
          name="update-required"
          options={{
            headerShown: false,
            gestureEnabled: false,
            animation: 'fade',
            animationDuration: theme.animations.durations.lg,
          }}
        />
      </Stack.Protected>
      {/* The tour is the one destination that stays registered: a first launch
          is held on it by the block below going away, not by a guard of its
          own, and it is worth seeing again. It is also the only one a reader
          may push, which is why its own screen sees itself out -- the guard
          releasing is no longer what takes it off screen. */}
      <Stack.Screen
        name="onboarding"
        options={{
          headerShown: false,
          animation: 'slide_from_bottom',
          animationDuration: theme.animations.durations.lg,
        }}
      />
      <Stack.Protected guard={activeGuard === 'welcome'} redirectTo={guardRedirect}>
        <Stack.Screen
          name="welcome"
          options={{
            headerShown: false,
            gestureEnabled: false,
            animation: 'fade',
            animationDuration: theme.animations.durations.lg,
          }}
        />
      </Stack.Protected>
      {/* AUTH - outside the block below, so signing in stays reachable while
          the tour holds the app, which is where it sends a reader with no
          account. A required update is the one guard that lets nobody
          through. */}
      <Stack.Protected guard={!user && activeGuard !== 'version'}>
        <Stack.Screen
          name="auth/index"
          options={{
            title: upperFirst(t('common.messages.welcome')),
            headerTransparent: true,
            headerStyle: { backgroundColor: 'transparent' },
            presentation: 'modal',
            animation: 'slide_from_bottom',
            animationDuration: theme.animations.durations.lg,
          }}
        />
        <Stack.Screen
          name="auth/login/index"
          options={{
            headerTitle: upperFirst(t('common.messages.login')),
            headerTransparent: true,
            headerStyle: { backgroundColor: 'transparent' },
            presentation: 'formSheet',
            sheetGrabberVisible: false,
            sheetAllowedDetents: 'fitToContents',
            sheetInitialDetentIndex: 0,
          }}
        />
        <Stack.Screen
          name="auth/login/otp"
          options={{
            headerTitle: upperFirst(t('common.messages.otp')),
            headerTransparent: true,
            headerStyle: { backgroundColor: 'transparent' },
            presentation: 'formSheet',
            sheetGrabberVisible: false,
            sheetAllowedDetents: 'fitToContents',
            sheetInitialDetentIndex: 0,
          }}
        />
        <Stack.Screen
          name="auth/signup"
          options={{
            headerTitle: upperFirst(t('common.messages.signup')),
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="auth/email-confirmed"
          options={{
            headerShown: false,
            // Nothing to dismiss by hand: it signs the reader in and the
            // router takes it away, or it bows out on its own.
            gestureEnabled: false,
            presentation: 'formSheet',
            sheetGrabberVisible: false,
            sheetAllowedDetents: 'fitToContents',
            sheetInitialDetentIndex: 0,
          }}
        />
        <Stack.Screen
          name="auth/forgot-password"
          options={{
            headerTitle: upperFirst(t('common.messages.forgot_password')),
            headerTransparent: true,
            headerStyle: { backgroundColor: 'transparent' },
            presentation: 'formSheet',
            sheetGrabberVisible: true,
            sheetAllowedDetents: 'fitToContents',
            sheetInitialDetentIndex: 0,
          }}
        />
        <Stack.Screen
          name="auth/reset-password"
          options={{
            headerTitle: upperFirst(t('common.messages.reset_your_password')),
            headerTransparent: true,
            headerStyle: { backgroundColor: 'transparent' },
            presentation: 'formSheet',
            sheetGrabberVisible: true,
            sheetAllowedDetents: 'fitToContents',
            sheetInitialDetentIndex: 0,
          }}
        />
      </Stack.Protected>
      <Stack.Protected guard={activeGuard === null} redirectTo={guardRedirect}>
        <Stack.Screen
          name="(tabs)"
          options={{
            headerShown: false,
            animation: 'fade',
            animationDuration: theme.animations.durations.lg,
          }}
        />
        {/* PLAYLISTS */}
        <Stack.Protected guard={!!user}>
          <Stack.Screen
            name="playlist/[playlist_id]/edit"
            options={{
              headerShown: false,
              presentation: 'modal',
              headerTransparent: false,
              ...(isLiquidGlassAvailable
                ? {
                    contentStyle: { backgroundColor: 'transparent' },
                    headerStyle: { backgroundColor: 'transparent' },
                  }
                : {}),
              gestureEnabled: false,
            }}
          />
          <Stack.Screen
            name="playlist/[playlist_id]/sort"
            options={{
              title: upperFirst(t('common.messages.edit_order')),
              presentation:
                Platform.OS === 'ios'
                  ? isLiquidGlassAvailable && osName !== 'iPadOS'
                    ? 'formSheet'
                    : 'modal'
                  : 'modal',
              sheetGrabberVisible: true,
              sheetAllowedDetents: [0.8],
              sheetInitialDetentIndex: 0,
              headerTransparent: true,
              ...(isLiquidGlassAvailable
                ? {
                    contentStyle: { backgroundColor: 'transparent' },
                    headerStyle: { backgroundColor: 'transparent' },
                  }
                : {}),
            }}
          />
          <Stack.Screen
            name="playlist/add/[type]/[id]"
            options={{
              title: upperFirst(t('common.messages.add_to_playlist')),
              // presentation:
              //   Platform.OS === 'ios'
              //     ? isLiquidGlassAvailable && osName !== 'iPadOS'
              //       ? 'formSheet'
              //       : 'modal'
              //     : 'modal',
              presentation: 'modal',
              sheetGrabberVisible: true,
              sheetAllowedDetents: [0.8],
              sheetInitialDetentIndex: 0,
              ...(isLiquidGlassAvailable
                ? {
                    contentStyle: { backgroundColor: 'transparent' },
                    headerStyle: { backgroundColor: 'transparent' },
                  }
                : {}),
            }}
          />
        </Stack.Protected>
        {/* MOVIES */}
        <Stack.Screen
          name="film/[film_id]/watched-dates"
          options={{
            title: upperFirst(t('common.messages.watched_dates')),
            presentation:
              Platform.OS === 'ios'
                ? isLiquidGlassAvailable && osName !== 'iPadOS'
                  ? 'formSheet'
                  : 'modal'
                : 'modal',
            sheetGrabberVisible: true,
            sheetAllowedDetents: [0.8],
            sheetInitialDetentIndex: 0,
            headerTransparent: false,
            ...(isLiquidGlassAvailable
              ? {
                  contentStyle: { backgroundColor: 'transparent' },
                  headerStyle: { backgroundColor: 'transparent' },
                }
              : {}),
          }}
        />
        <Stack.Screen
          name="film/[film_id]/log"
          options={{
            presentation: 'formSheet',
            sheetGrabberVisible: true,
            sheetAllowedDetents: 'fitToContents',
            sheetInitialDetentIndex: 0,
            ...(isLiquidGlassAvailable
              ? {
                  contentStyle: { backgroundColor: 'transparent' },
                  headerStyle: { backgroundColor: 'transparent' },
                }
              : {}),
          }}
        />
        {/* TV SERIES */}
        <Stack.Screen
          name="tv-series/[tv_series_id]/log"
          options={{
            presentation: 'formSheet',
            sheetGrabberVisible: true,
            sheetAllowedDetents: 'fitToContents',
            sheetInitialDetentIndex: 0,
            ...(isLiquidGlassAvailable
              ? {
                  contentStyle: { backgroundColor: 'transparent' },
                  headerStyle: { backgroundColor: 'transparent' },
                }
              : {}),
          }}
        />
        {/* REVIEW COMMENTS */}
        <Stack.Screen
          name="user/[username]/film/[film_id]/comments"
          options={{
            presentation: 'formSheet',
            sheetGrabberVisible: true,
            sheetAllowedDetents: [0.8, 1],
            sheetInitialDetentIndex: 0,
            headerTransparent: true,
            ...(isLiquidGlassAvailable
              ? {
                  contentStyle: { backgroundColor: 'transparent' },
                  headerStyle: { backgroundColor: 'transparent' },
                }
              : {}),
          }}
        />
        <Stack.Screen
          name="user/[username]/tv-series/[tv_series_id]/comments"
          options={{
            presentation: 'formSheet',
            sheetGrabberVisible: true,
            sheetAllowedDetents: [0.8, 1],
            sheetInitialDetentIndex: 0,
            headerTransparent: true,
            ...(isLiquidGlassAvailable
              ? {
                  contentStyle: { backgroundColor: 'transparent' },
                  headerStyle: { backgroundColor: 'transparent' },
                }
              : {}),
          }}
        />
        <Stack.Screen
          name="tv-series/[tv_series_id]/season/[season_number]/log"
          options={{
            presentation: 'formSheet',
            sheetGrabberVisible: true,
            sheetAllowedDetents: 'fitToContents',
            sheetInitialDetentIndex: 0,
            ...(isLiquidGlassAvailable
              ? {
                  contentStyle: { backgroundColor: 'transparent' },
                  headerStyle: { backgroundColor: 'transparent' },
                }
              : {}),
          }}
        />
        <Stack.Screen
          name="tv-series/[tv_series_id]/season/[season_number]/episode/[episode_number]/log"
          options={{
            presentation: 'formSheet',
            sheetGrabberVisible: true,
            sheetAllowedDetents: 'fitToContents',
            sheetInitialDetentIndex: 0,
            ...(isLiquidGlassAvailable
              ? {
                  contentStyle: { backgroundColor: 'transparent' },
                  headerStyle: { backgroundColor: 'transparent' },
                }
              : {}),
          }}
        />
        {/* RECOS */}
        <Stack.Protected guard={!!user}>
          <Stack.Screen
            name="reco/send/[type]/[id]"
            options={{
              title: upperFirst(t('common.messages.send_to_friend')),
              // presentation:
              //   Platform.OS === 'ios'
              //     ? isLiquidGlassAvailable && osName !== 'iPadOS'
              //       ? 'formSheet'
              //       : 'modal'
              //     : 'modal',
              presentation: 'modal',
              sheetGrabberVisible: true,
              sheetAllowedDetents: [0.8],
              sheetInitialDetentIndex: 0,
              ...(isLiquidGlassAvailable
                ? {
                    contentStyle: { backgroundColor: 'transparent' },
                    headerStyle: { backgroundColor: 'transparent' },
                  }
                : {}),
            }}
          />
        </Stack.Protected>
        {/* NOTIFICATIONS */}
        <Stack.Protected guard={!!user}>
          <Stack.Screen
            name="notifications"
            options={{
              title: upperFirst(t('common.messages.notification', { count: 2 })),
              presentation: Platform.select({
                android: 'formSheet',
                default: 'modal',
              }),
            }}
          />
        </Stack.Protected>
        {/* FOLLOW REQUESTS */}
        <Stack.Protected guard={!!user}>
          <Stack.Screen
            name="follow-requests"
            options={{
              title: upperFirst(t('common.messages.follow_requests')),
              presentation: Platform.select({
                android: 'formSheet',
                default: 'modal',
              }),
            }}
          />
        </Stack.Protected>
        {/* SETTINGS */}
        <Stack.Screen
          name="settings/index"
          options={{ headerTitle: upperFirst(t('pages.settings.label')) }}
        />
        <Stack.Screen
          name="settings/appearance"
          options={{ headerTitle: upperFirst(t('pages.settings.appearance.label')) }}
        />
        <Stack.Protected guard={!!user}>
          <Stack.Screen
            name="settings/profile"
            options={{ headerTitle: upperFirst(t('pages.settings.profile.label')) }}
          />
          <Stack.Screen
            name="settings/account"
            options={{ headerTitle: upperFirst(t('pages.settings.account.label')) }}
          />
          <Stack.Screen
            name="settings/subscription"
            options={{ headerTitle: upperFirst(t('pages.settings.subscription.label')) }}
          />
          <Stack.Screen
            name="settings/security"
            options={{ headerTitle: upperFirst(t('pages.settings.security.label')) }}
          />
          <Stack.Screen
            name="settings/notifications"
            options={{ headerTitle: upperFirst(t('pages.settings.notifications.label')) }}
          />
          <Stack.Screen
            name="settings/data/(main)"
            options={{ headerTitle: upperFirst(t('pages.settings.data.label')) }}
          />
        </Stack.Protected>
        {/* IMPORTS */}
        <Stack.Protected guard={!!user}>
          <Stack.Screen
            name="settings/data/import/add"
            options={{
              headerShown: false,
              presentation: 'formSheet',
              sheetGrabberVisible: true,
              sheetAllowedDetents: [0.4, 0.8],
              sheetInitialDetentIndex: 0,
              ...(isLiquidGlassAvailable
                ? {
                    contentStyle: { backgroundColor: 'transparent' },
                    headerStyle: { backgroundColor: 'transparent' },
                  }
                : {}),
            }}
          />
          <Stack.Screen
            name="settings/data/import/[import_id]"
            options={{
              headerShown: false,
              presentation: 'modal',
              headerTransparent: false,
              gestureEnabled: false,
              ...(isLiquidGlassAvailable
                ? {
                    contentStyle: { backgroundColor: 'transparent' },
                    headerStyle: { backgroundColor: 'transparent' },
                  }
                : {}),
            }}
          />
        </Stack.Protected>
        {/* ABOUT */}
        <Stack.Screen
          name="about/index"
          options={{ headerTitle: upperFirst(t('common.messages.about')) }}
        />
        {/* LEGAL */}
        <Stack.Screen name="legal/terms-of-use" options={{ headerShown: false }} />
        <Stack.Screen name="legal/privacy-policy" options={{ headerShown: false }} />

        <Stack.Screen
          name="explore"
          options={{
            title: upperFirst(t('common.messages.explore')),
            headerTitle: () => <></>,
            headerTransparent: true,
            headerStyle: { backgroundColor: 'transparent' },
          }}
        />
        <Stack.Protected guard={!!user} redirectTo={{ pathname: '/auth/login' }}>
          <Stack.Screen name="upgrade" options={{ presentation: 'fullScreenModal' }} />
        </Stack.Protected>
      </Stack.Protected>
    </Stack>
  );
};

const RootLayout = () => {
  const hasMounted = useRef(false);
  const [isColorSchemeLoaded, setIsColorSchemeLoaded] = useState(false);

  // Set the Android navigation bar color
  useIsomorphicLayoutEffect(() => {
    if (hasMounted.current) {
      return;
    }
    setAndroidNavigationBar('dark');
    setIsColorSchemeLoaded(true);
    hasMounted.current = true;
  }, []);

  if (!isColorSchemeLoaded) {
    return null;
  }

  return (
    <Providers>
      <StatusBar />
      <RootLayoutNav />
    </Providers>
  );
};

export default Sentry.wrap(RootLayout);
