import type { ExpoConfig, ConfigContext } from 'expo/config';
import packageInfo from './package.json' with { type: 'json' };

const IS_DEV = process.env.APP_VARIANT === 'development';
const IS_PREVIEW = process.env.APP_VARIANT === 'preview';

const getUniqueIdentifier = () => {
  return 'com.recomend.app';
};

const getAppName = () => {
  if (IS_DEV) {
    return 'Recomend (Dev)';
  }

  if (IS_PREVIEW) {
    return 'Recomend (Preview)';
  }

  return 'Recomend';
};

const getWebDomain = () => {
  return process.env.EXPO_PUBLIC_WEB_APP;
};

const getGoogleServicesFilePath = () => {
  return process.env.GOOGLE_SERVICES_JSON || './google-services.json';
};

const getGoogleServiceInfoFile = () => {
  return process.env.GOOGLE_SERVICE_INFO_PLIST || './GoogleService-Info.plist';
};

const getProjectId = () => {
  return 'cc8f56b7-1052-4648-8e65-43fb7acbf4d8';
};

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: getAppName(),
  slug: 'recomend',
  platforms: ['ios', 'android'],
  version: packageInfo.version,
  runtimeVersion: {
    policy: 'fingerprint',
  },
  updates: {
    checkAutomatically: 'ON_LOAD',
    url: `https://u.expo.dev/${getProjectId()}`,
  },
  orientation: 'portrait',
  icon: './src/assets/images/app/icons/icon.png',
  scheme: 'recomend',
  userInterfaceStyle: 'automatic',
  assetBundlePatterns: ['**/*'],
  ios: {
    supportsTablet: true,
    googleServicesFile: getGoogleServiceInfoFile(),
    bundleIdentifier: getUniqueIdentifier(),
    appleTeamId: 'G87KW7348W',
    associatedDomains: [`applinks:${getWebDomain()}`],
    icon: {
      light: './src/assets/images/app/icons/icon-light.png',
      dark: './src/assets/images/app/icons/icon-dark.png',
      tinted: './src/assets/images/app/icons/icon-tinted.png',
    },
    infoPlist: {
      // Screenshot builds are development builds under the store name, which iPadOS shows in its
      // status bar (apps/mobile/scripts/showcase-capture.ts).
      ...(process.env.SHOWCASE_BUILD === 'true' && { CFBundleDisplayName: 'Recomend' }),
      ITSAppUsesNonExemptEncryption: false,
      // UIDesignRequiresCompatibility: true, // Disable iOS 26 Liquid Glass effect
      NSLocationWhenInUseUsageDescription:
        'Your location is used to show relevant content based on where you are.',
      NSCameraUsageDescription:
        'The camera is used to upload profile pictures, playlist covers, and story background images.',
      NSPhotoLibraryUsageDescription:
        'Photos are used to select profile images, playlist covers, and shared story backgrounds.',
      // Required host-app side of Communication Notifications, alongside
      // the entitlement below and the notification-service target's own
      // Info.plist/entitlements (targets/notification-service).
      NSUserActivityTypes: ['INSendMessageIntent'],
    },
    entitlements: {
      'com.apple.developer.usernotifications.communication': true,
    },
    usesAppleSignIn: true,
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './src/assets/images/app/icons/adaptive-icon.png',
      monochromeImage: './src/assets/images/app/icons/adaptive-icon-monochrome.png',
      backgroundColor: '#0b0909',
    },
    package: getUniqueIdentifier(),
    intentFilters: [
      {
        action: 'VIEW',
        autoVerify: true,
        data: [
          {
            scheme: 'https',
            host: getWebDomain(),
            pathPrefix: '/',
          },
        ],
        category: ['BROWSABLE', 'DEFAULT'],
      },
    ],
    permissions: ['android.permission.RECORD_AUDIO'],
    blockedPermissions: ['com.google.android.gms.permission.AD_ID'],
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON || getGoogleServicesFilePath(),
  },
  web: {
    bundler: 'metro',
    output: 'static',
    favicon: './src/assets/images/app/icons/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-localization',
    'expo-video',
    [
      'expo-build-properties',
      {
        ios: {
          deploymentTarget: '16.4',
          useFrameworks: 'static',
        },
        android: {
          buildArchs: ['arm64-v8a', 'armeabi-v7a'],
          // The development variant talks to a local API over plain HTTP, Release builds included.
          usesCleartextTraffic: IS_DEV,
        },
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission:
          'Select images to upload profile pictures, playlist covers, and story backgrounds.',
      },
    ],
    'expo-secure-store',
    [
      'expo-notifications',
      {
        sounds: ['./src/assets/sounds/notif.wav'],
      },
    ],
    'expo-web-browser',
    [
      'expo-splash-screen',
      {
        image: './src/assets/images/app/splash/splash-icon.png',
        imageWidth: 200,
        resizeMode: 'contain',
        backgroundColor: '#0b0909',
        dark: {
          image: './src/assets/images/app/splash/splash-icon-dark.png',
          backgroundColor: '#0b0909',
        },
      },
    ],
    [
      'react-native-share',
      {
        ios: ['fb', 'fb-messenger', 'instagram', 'twitter', 'tiktoksharesdk', 'whatsapp'],
        android: [
          'com.facebook.katana',
          'com.facebook.orca',
          'com.instagram.android',
          'com.twitter.android',
          'com.zhiliaoapp.musically',
          'com.whatsapp',
        ],
        enableBase64ShareAndroid: true,
      },
    ],
    [
      '@react-native-google-signin/google-signin',
      {
        iosUrlScheme: 'com.googleusercontent.apps.413826532912-vt9h8pp36bbk9akq5lshsmf3joqoapmn',
      },
    ],
    ['expo-apple-authentication'],
    [
      '@sentry/react-native/expo',
      {
        url: 'https://sentry.io/',
        project: process.env.SENTRY_PROJECT,
        organization: process.env.SENTRY_ORG,
      },
    ],
    '@maplibre/maplibre-react-native',
    [
      'expo-media-library',
      {
        photosPermission: 'Allow $(PRODUCT_NAME) to access your photos.',
        savePhotosPermission: 'Allow $(PRODUCT_NAME) to save photos.',
        isAccessMediaLocationEnabled: true,
        granularPermissions: ['audio', 'photo'],
      },
    ],
    [
      'react-native-fbsdk-next',
      {
        appID: process.env.EXPO_PUBLIC_FACEBOOK_APP_ID,
        clientToken: process.env.EXPO_PUBLIC_FACEBOOK_CLIENT_TOKEN,
        displayName: getAppName(),
        scheme: process.env.EXPO_PUBLIC_FACEBOOK_APP_ID
          ? `fb${process.env.EXPO_PUBLIC_FACEBOOK_APP_ID}`
          : undefined,
        advertiserIDCollectionEnabled: false,
        autoLogAppEventsEnabled: false,
        isAutoInitEnabled: true,
        iosUserTrackingPermission: false,
      },
    ],
    [
      'expo-document-picker',
      {
        filePermission: 'Select files to upload',
      },
    ],
    '@bacons/apple-targets',
    [
      'expo-widgets',
      {
        widgets: [
          {
            name: 'BookmarksWidget',
            displayName: 'For later',
            description: 'Your saved movies and TV series.',
            ios: {
              supportedFamilies: ['systemSmall', 'systemMedium'],
              configuration: {
                title: 'Order',
                description: 'Choose how items are ordered.',
                parameters: {
                  order: {
                    title: 'Order',
                    type: 'enum',
                    default: 'recent',
                    values: [
                      { name: 'Recently added', value: 'recent' },
                      { name: 'Random', value: 'random' },
                    ],
                  },
                },
              },
            },
          },
          {
            name: 'RecosWidget',
            displayName: 'Recos',
            description: 'Movies and TV series recommended to you.',
            ios: {
              supportedFamilies: ['systemSmall', 'systemMedium'],
              configuration: {
                title: 'Order',
                description: 'Choose how items are ordered.',
                parameters: {
                  order: {
                    title: 'Order',
                    type: 'enum',
                    default: 'recent',
                    values: [
                      { name: 'Recently received', value: 'recent' },
                      { name: 'Random', value: 'random' },
                    ],
                  },
                },
              },
            },
          },
        ],
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    webDomain: getWebDomain(),
    router: {
      origin: false,
    },
    eas: {
      projectId: getProjectId(),
    },
  },
  owner: 'lxup',
});
