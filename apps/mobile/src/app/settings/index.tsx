import { useToast } from '../../components/Toast';
import { Button } from '../../components/ui/Button';
import { Text } from '../../components/ui/text';
import { View } from '../../components/ui/view';
import { Icons } from '../../constants/Icons';
import tw from '../../lib/tw';
import { useAuth } from '../../providers/AuthProvider';
import { useVersionPolicy } from '../../providers/VersionPolicyProvider';
import { MOBILE_APP_STORE_URL } from '../../lib/api/app-version';
import { useTheme } from '../../providers/ThemeProvider';
import { LegendList } from '@legendapp/list/react-native';
import { AuthError } from 'expo-auth-session';
import { Href, useRouter } from 'expo-router';
import { upperFirst } from 'lodash';
import { LucideIcon } from 'lucide-react-native';
import { useCallback, useMemo } from 'react';
import { Alert, Linking, Pressable } from 'react-native';
import { useFormatter, useTranslations } from 'use-intl';
import * as Application from 'expo-application';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import app from '../../constants/app';
import { Badge } from '../../components/ui/Badge';
import { client } from '@libs/api-js';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type BaseRoute = {
  label: string;
  icon: LucideIcon;
  authOnly?: boolean;
  color?: string;
  rightComponent?: React.ReactNode;
};

type Route = BaseRoute &
  (
    | {
        route: Href;
        onPress?: never;
      }
    | {
        onPress: () => void;
        route?: never;
      }
  );

// An OTA update replaces the JS, not the binary: the version it was released as comes with
// its config, while nativeApplicationVersion stays the store build's.
const nativeVersion = Application.nativeApplicationVersion;
const appVersion = Constants.expoConfig?.version ?? nativeVersion;
const runningUpdate =
  Updates.isEnabled && !Updates.isEmbeddedLaunch && Updates.updateId
    ? { id: Updates.updateId.slice(0, 7), createdAt: Updates.createdAt }
    : null;

const SettingsScreen = () => {
  const { user, customerInfo, logout, forceLogout } = useAuth();
  const { colors, mode, theme } = useTheme();
  const toast = useToast();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const t = useTranslations();
  const format = useFormatter();
  const { isUpdateAvailable } = useVersionPolicy();
  const storeUrl = isUpdateAvailable ? MOBILE_APP_STORE_URL : null;

  const handleLogout = useCallback(async () => {
    try {
      await logout();
    } catch (error) {
      let errorMessage = upperFirst(t('common.messages.an_error_occurred'));
      if (error instanceof AuthError) {
        errorMessage = upperFirst(t('common.messages.error'));
      }
      toast.error(upperFirst(t('common.messages.error')), { description: errorMessage });
      await forceLogout();
    }
    router.dismissTo('/');
  }, [logout, forceLogout, t, toast, router]);
  const handleLogoutButtonPress = useCallback(() => {
    Alert.alert(
      upperFirst(t('common.messages.are_u_sure')),
      undefined,
      [
        {
          text: upperFirst(t('common.messages.cancel')),
          style: 'cancel',
        },
        {
          text: upperFirst(t('common.messages.logout')),
          style: 'destructive',
          onPress: handleLogout,
        },
      ],
      {
        userInterfaceStyle: mode,
      },
    );
  }, [handleLogout, t, mode]);
  const routes = useMemo((): Route[] => {
    const routes: Route[] = [
      ...(storeUrl
        ? [
            {
              label: upperFirst(t('common.messages.update_app')),
              onPress: () => Linking.openURL(storeUrl),
              icon: Icons.Download,
              color: colors.primary,
            },
          ]
        : []),
      {
        label: upperFirst(t('pages.settings.profile.label')),
        route: '/settings/profile',
        icon: Icons.User,
        authOnly: true,
      },
      {
        label: upperFirst(t('pages.settings.account.label')),
        route: '/settings/account',
        icon: Icons.Lock,
        authOnly: true,
      },
      {
        label: upperFirst(t('pages.settings.subscription.label')),
        route: '/settings/subscription',
        icon: Icons.CreditCard,
        authOnly: true,
        rightComponent:
          customerInfo?.activeSubscriptions.length === 0 && user?.isPremium !== true ? (
            <Pressable onPress={() => router.push({ pathname: '/upgrade' })}>
              <Badge variant="accent-yellow">
                {upperFirst(t('common.messages.upgrade_to_plan', { plan: 'Premium' }))}
              </Badge>
            </Pressable>
          ) : undefined,
      },
      {
        label: upperFirst(t('pages.settings.security.label')),
        route: '/settings/security',
        icon: Icons.Shield,
        authOnly: true,
      },
      {
        label: upperFirst(t('pages.settings.notifications.label')),
        route: '/settings/notifications',
        icon: Icons.Bell,
        authOnly: true,
      },
      {
        label: upperFirst(t('pages.settings.data.label')),
        route: '/settings/data/imports',
        icon: Icons.Database,
        authOnly: true,
      },
      {
        label: upperFirst(t('pages.settings.appearance.label')),
        route: '/settings/appearance',
        icon: Icons.Eye,
      },
      {
        label: upperFirst(t('pages.settings.onboarding.label')),
        route: '/onboarding',
        icon: Icons.onboarding,
      },
      {
        label: upperFirst(t('common.messages.terms_of_use')),
        route: '/legal/terms-of-use',
        icon: Icons.TermsOfUse,
      },
      {
        label: upperFirst(t('common.messages.privacy_policy')),
        route: '/legal/privacy-policy',
        icon: Icons.PrivacyPolicy,
      },
      { label: upperFirst(t('common.messages.about')), route: '/about', icon: Icons.info },
      {
        label: upperFirst(t('common.messages.logout')),
        onPress: handleLogoutButtonPress,
        icon: Icons.logout,
        authOnly: true,
        color: colors.destructive,
      },
    ];
    return routes.filter((route) => !route.authOnly || (route.authOnly && user));
  }, [
    t,
    user,
    handleLogoutButtonPress,
    colors.destructive,
    colors.primary,
    customerInfo,
    router,
    storeUrl,
  ]);

  const renderItem = useCallback(
    ({ item, index }: { item: Route; index: number }) => (
      <Button
        variant="ghost"
        size="fit"
        icon={item.icon}
        iconProps={{
          color: item.color || colors.foreground,
        }}
        onPress={() => {
          if ('onPress' in item && item.onPress) {
            item.onPress();
          } else if (item.route) {
            router.push(item.route);
          }
        }}
        style={[
          {
            paddingVertical: theme.spaces.horizontal,
            paddingLeft: insets.left + theme.spaces.horizontal,
            paddingRight: insets.right + theme.spaces.horizontal,
          },
        ]}
      >
        <View style={tw`flex-1 flex-row items-center gap-2 justify-between`}>
          <Text style={{ color: item.color || colors.foreground }}>{item.label}</Text>
          <View style={tw`flex-row items-center gap-2`}>
            {item.rightComponent}
            <Icons.ChevronRight color={item.color || colors.mutedForeground} size={16} />
          </View>
        </View>
      </Button>
    ),
    [colors.foreground, colors.mutedForeground, router, insets.left, insets.right, theme],
  );

  const renderFooter = useCallback(
    () => (
      <Pressable
        onPress={() =>
          Alert.alert(
            `DEBUG`,
            [
              `Api URL: ${client.getConfig().baseUrl}`,
              `Build: ${nativeVersion} (${Application.nativeBuildVersion})`,
              `Runtime: ${Updates.runtimeVersion}`,
              `Channel: ${Updates.channel}`,
              `Update: ${Updates.isEmbeddedLaunch ? 'embedded' : Updates.updateId}`,
            ].join('\n'),
          )
        }
        style={[
          tw`items-center justify-center`,
          {
            paddingLeft: insets.left + theme.spaces.horizontal,
            paddingRight: insets.right + theme.spaces.horizontal,
            paddingVertical: theme.spaces.md * 2,
          },
        ]}
      >
        <Text textColor="muted">
          {app.name} •{' '}
          {upperFirst(t('common.messages.version_value', { value: appVersion || 'N/A' }))}
        </Text>
        {runningUpdate && (
          <Text textColor="muted" style={tw`text-xs`}>
            {nativeVersion} · OTA {runningUpdate.id}
            {runningUpdate.createdAt &&
              ` · ${format.dateTime(runningUpdate.createdAt, { dateStyle: 'medium' })}`}
          </Text>
        )}
      </Pressable>
    ),
    [format, t, insets.left, insets.right, theme],
  );

  return (
    <>
      <LegendList
        data={routes}
        renderItem={renderItem}
        contentContainerStyle={{
          paddingBottom: insets.bottom + theme.spaces.md,
        }}
        ItemSeparatorComponent={() => (
          <View style={[{ backgroundColor: colors.muted, height: 1 }, tw` w-full`]} />
        )}
        keyExtractor={useCallback((_: Route, number: number) => number.toString(), [])}
        ListFooterComponent={renderFooter}
      />
    </>
  );
};

export default SettingsScreen;
