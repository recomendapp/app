import { forwardRef, useCallback, useMemo, useState } from 'react';
import { BottomSheetProps } from '../../BottomSheetManager';
import TrueSheet from '../../../ui/TrueSheet';
import tw from '../../../../lib/tw';
import Share, { Social } from 'react-native-share';
import Constants from 'expo-constants';
import { Text } from '../../../ui/text';
import { Button } from '../../../ui/Button';
import { Separator } from '../../../ui/separator';
import { Icons } from '../../../../constants/Icons';
import * as Clipboard from 'expo-clipboard';
import { upperFirst } from 'lodash';
import { useTranslations } from 'use-intl';
import { ShareViewRef } from '../../../share/type';
import { LucideIcon, LucideProps } from 'lucide-react-native';
import { useToast } from '../../../Toast';
import { View } from '../../../ui/view';
import { BrandIcon, BrandIconProps } from '../../../../lib/icons';
import { useTheme } from '../../../../providers/ThemeProvider';
import { Linking, ScrollView } from 'react-native';
import * as env from '../../../../env';
import { Asset, getPermissionsAsync, requestPermissionsAsync } from 'expo-media-library';
import { File, Directory, Paths } from 'expo-file-system';
import { FlashList } from '@shopify/flash-list';
import { logger } from '../../../../logger';
import { Href, Link } from 'expo-router';
import { isIpad } from '../../../../platform/detection';

const SHARE_DIRECTORY = new Directory(Paths.cache, 'share_temp');

type SharePlatform = {
  label: string;
  icon:
    | { component: LucideIcon; props?: LucideProps }
    | { component: BrandIcon; props?: BrandIconProps };
  onPress: () => Promise<void>;
};

interface BottomSheetShareLayoutProps extends BottomSheetProps {
  path: Href;
  contentRef: React.RefObject<ShareViewRef | null>;
  children?: React.ReactNode;
}

const BottomSheetShareLayout = forwardRef<
  React.ComponentRef<typeof TrueSheet>,
  BottomSheetShareLayoutProps
>(({ id, path, contentRef, children, ...props }, ref) => {
  const toast = useToast();
  const t = useTranslations();
  const { colors, mode, theme } = useTheme();
  const stringPath = useMemo(() => Link.resolveHref(path), [path]);
  const url = `https://${Constants.expoConfig?.extra?.webDomain}${stringPath}`;

  // REFs
  const [loadingPlatform, setLoadingPlatform] = useState<number | null>(null);

  const sharePlatform = useMemo(
    (): SharePlatform[] => [
      {
        label: upperFirst(t('common.messages.copy_link')),
        icon: { component: Icons.link, props: { color: colors.foreground } },
        onPress: async () => {
          await Clipboard.setStringAsync(url);
          toast.success(upperFirst(t('common.messages.copied', { count: 1, gender: 'male' })));
        },
      },
      {
        label: upperFirst(t('common.messages.story', { count: 2 })),
        icon: { component: Icons.brands.instagram },
        onPress: async () => {
          const data = await contentRef.current?.capture();
          if (!data) return;
          await Share.shareSingle({
            social: Social.InstagramStories,
            appId: env.FACEBOOK_APP_ID,
            title: 'Recomend',
            stickerImage: data.sticker,
            backgroundImage: data.backgroundImage,
            backgroundTopColor: data.backgroundTopColor,
            backgroundBottomColor: data.backgroundBottomColor,
            backgroundVideo: data.backgroundVideo,
            useInternalStorage: true,
          });
        },
      },
      {
        label: 'WhatsApp',
        icon: { component: Icons.brands.whatsapp },
        onPress: async () => {
          await Share.shareSingle({
            social: Social.Whatsapp,
            appId: env.FACEBOOK_APP_ID,
            title: 'Recomend',
            message: '', // Isn't optional
            url: url,
          });
        },
      },
      {
        label: upperFirst(t('common.messages.message', { count: 2 })),
        icon: { component: Icons.brands.instagram },
        onPress: async () => {
          await Share.shareSingle({
            social: Social.Instagram,
            appId: env.FACEBOOK_APP_ID,
            title: 'Recomend',
            message: url,
            type: 'text/plain',
          });
        },
      },
      {
        label: 'X',
        icon: { component: Icons.brands.x, props: { variant: mode } },
        onPress: async () => {
          const appUrl = `twitter://post?message=${encodeURIComponent(url)}`;
          const webUrl = `https://x.com/intent/tweet?url=${encodeURIComponent(url)}`;
          const canOpenApp = await Linking.canOpenURL(appUrl);
          await Linking.openURL(canOpenApp ? appUrl : webUrl);
        },
      },
      {
        label: 'Messenger',
        icon: { component: Icons.brands.messenger },
        onPress: async () => {
          await Share.shareSingle({
            social: Social.Messenger,
            appId: env.FACEBOOK_APP_ID,
            title: 'Recomend',
            url: url,
          });
        },
      },
      {
        label: 'Flux',
        icon: { component: Icons.brands.facebook },
        onPress: async () => {
          await Linking.openURL(
            `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
          );
        },
      },
      {
        label: upperFirst(t('common.messages.download')),
        icon: { component: Icons.Download, props: { color: colors.foreground } },
        onPress: async () => {
          let downloaded = 0;
          const data = await contentRef.current?.capture();
          if (!data) return;

          const { status, canAskAgain } = await getPermissionsAsync(true);
          if (status !== 'granted' && canAskAgain) {
            const { status: newStatus } = await requestPermissionsAsync();
            if (newStatus !== 'granted') {
              toast.error(upperFirst(t('common.messages.photo_library_permission_denied')));
              return;
            }
          } else if (status !== 'granted' && !canAskAgain) {
            toast.error(upperFirst(t('common.messages.photo_library_permission_denied')));
            return;
          }

          const saveTempImage = async (uri: string, name: string) => {
            if (!uri) return;

            if (!SHARE_DIRECTORY.exists) {
              SHARE_DIRECTORY.create({ intermediates: true });
            }
            const entries = SHARE_DIRECTORY.list();
            entries.forEach((entry) => {
              console.log(`- ${entry.name} (isFile: ${entry instanceof File})`);
              if (entry instanceof File) {
                entry.delete();
              }
            });

            if (uri.startsWith('data:image')) {
              const matches = uri.match(/data:image\/(\w+);base64,/);
              const extension = matches ? matches[1] : 'png';

              const fileName = `share_temp_${name}_${Date.now()}.${extension}`;
              const file = new File(SHARE_DIRECTORY, fileName);

              const base64Data = uri.split(',')[1];
              const bytes = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));
              file.write(bytes);
              await Asset.create(file.uri);
              file.delete();
            } else {
              await Asset.create(uri);
            }
          };

          if (data.sticker) {
            await saveTempImage(data.sticker, 'sticker');
            downloaded += 1;
          }
          if (data.backgroundImage) {
            await saveTempImage(data.backgroundImage, 'backgroundImage');
            downloaded += 1;
          }

          toast.success(
            upperFirst(t('common.messages.downloaded', { count: downloaded, gender: 'female' })),
          );
        },
      },
      {
        label: upperFirst(t('common.messages.more')),
        icon: { component: Icons.EllipsisHorizontal, props: { color: colors.foreground } },
        onPress: async () => {
          await Share.open({
            url: url,
            title: 'Recomend',
            failOnCancel: false,
          });
        },
      },
    ],
    [colors, mode, contentRef, url, t, toast],
  );

  // Handlers
  const handlePlatformPress = useCallback(
    (item: SharePlatform, index: number) => async () => {
      setLoadingPlatform(index);
      try {
        await item.onPress();
      } catch (error) {
        logger.error('Error sharing', { error, tags: { platform: item.label } });
        toast.error(upperFirst(t('common.messages.an_error_occurred')));
      } finally {
        setLoadingPlatform(null);
      }
    },
    [toast, t],
  );

  const renderItem = useCallback(
    ({ item, index }: { item: SharePlatform; index: number }) => (
      <Button
        variant="ghost"
        size="fit"
        onPress={handlePlatformPress(item, index)}
        loading={loadingPlatform === index}
      >
        <View style={[tw`items-center justify-center`, { gap: theme.spaces.sm }]}>
          <item.icon.component
            width={theme.input.height.md}
            height={theme.input.height.md}
            {...item.icon.props}
          />
          <Text style={tw`mt-1 text-sm`}>{item.label}</Text>
        </View>
      </Button>
    ),
    [handlePlatformPress, loadingPlatform, theme],
  );

  return (
    <TrueSheet
      ref={ref}
      // scrollable={Platform.OS === 'ios' ? true : false}
      {...props}
    >
      <ScrollView
        bounces={false}
        contentContainerStyle={{
          gap: theme.spaces.md,
          paddingTop: theme.spaces.md * 2,
          // A sheet floating on an iPad leaves its contents on its bottom edge.
          paddingBottom: isIpad ? theme.spaces.vertical : 0,
        }}
        nestedScrollEnabled
      >
        <Text variant="title" style={tw`text-center`}>
          {upperFirst(t('common.messages.share'))}
        </Text>
        {children}
        {children && <Separator />}

        <FlashList
          data={sharePlatform}
          renderItem={renderItem}
          extraData={loadingPlatform}
          contentContainerStyle={{
            paddingHorizontal: theme.spaces.horizontal * 2,
          }}
          ItemSeparatorComponent={() => <View style={{ width: theme.spaces['3xl'] }} />}
          keyExtractor={useCallback((item: SharePlatform, index: number) => index.toString(), [])}
          horizontal
          showsHorizontalScrollIndicator={false}
        />
      </ScrollView>
    </TrueSheet>
  );
});

BottomSheetShareLayout.displayName = 'BottomSheetShareLayout';

export default BottomSheetShareLayout;
