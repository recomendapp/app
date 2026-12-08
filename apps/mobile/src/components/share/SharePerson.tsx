import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { View } from '../ui/view';
import tw from '../../lib/tw';
import { ImageWithFallback } from '../utils/ImageWithFallback';
import ViewShot, { type ViewShotRef } from 'react-native-view-shot';
import { Text } from '../ui/text';
import { Icons } from '../../constants/Icons';
import { Button } from '../ui/Button';
import { SOCIAL_CARD_WIDTH } from '../../theme/globals';
import WheelSelector from '../ui/WheelSelector';
import { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useTheme } from '../../providers/ThemeProvider';
import { CaptureResult, ShareViewRef } from './type';
import { LucideIcon } from 'lucide-react-native';
import { router } from 'expo-router';
import { ScaledCapture } from '../ui/ScaledCapture';
import { useSafeAreaFrame } from 'react-native-safe-area-context';
import { clamp } from 'lodash';
import { useImagePalette } from '../../hooks/useImagePalette';
import Color from 'color';
import { ShapeVerticalRoundedBackground } from '../../lib/icons';
import { PersonCompact } from '@libs/api-js';
import { getTmdbImage } from '../../lib/tmdb/getTmdbImage';

interface SharePersonProps extends React.ComponentProps<typeof ViewShot> {
  person: PersonCompact;
  variant?: 'default';
  isPremium?: boolean;
}

type EditType = 'poster' | 'background';

type EditOption = {
  value: EditType;
  icon: LucideIcon;
};

const ITEM_WIDTH = 64;
const ITEM_SPACING = 8;

const EditOptionsSelector = ({
  editOptions,
  activeEditingOption,
  setActiveEditingOption,
}: {
  editOptions: EditOption[];
  activeEditingOption: EditType;
  setActiveEditingOption: (value: EditType) => void;
}) => {
  const { colors, theme } = useTheme();
  const renderEditItem = useCallback(
    (item: EditOption, isActive: boolean) => {
      return (
        <View
          style={[
            tw`rounded-full items-center justify-center w-full aspect-square border`,
            {
              backgroundColor: colors.muted,
              borderColor: isActive ? colors.foreground : colors.border,
            },
          ]}
        >
          <item.icon size={20} color={colors.foreground} />
        </View>
      );
    },
    [colors.border, colors.foreground, colors.muted],
  );

  const handleSelectionChange = useCallback(
    (item: EditOption) => {
      setActiveEditingOption(item.value);
    },
    [setActiveEditingOption],
  );

  const initialIndex = useMemo(() => {
    const isFind = editOptions.findIndex((e) => e.value === activeEditingOption);
    return isFind === -1 ? 0 : isFind;
  }, [editOptions, activeEditingOption]);

  const keyExtractor = useCallback((item: EditOption) => item.value, []);

  return (
    <WheelSelector
      data={editOptions}
      extraData={activeEditingOption}
      entering={FadeInDown}
      exiting={FadeOutDown}
      renderItem={renderEditItem}
      keyExtractor={keyExtractor}
      onSelectionChange={handleSelectionChange}
      initialIndex={initialIndex}
      enableHaptics={true}
      itemWidth={theme.input.height.md}
      style={{
        marginVertical: theme.spaces.md,
      }}
    />
  );
};

/* -------------------------------- VARIANTS -------------------------------- */
const SharePersonDefault = ({
  person,
  poster,
  scale = 1,
}: {
  person: PersonCompact;
  poster: string | undefined;
  scale?: number;
}) => {
  const { colors, theme } = useTheme();
  return (
    <View
      style={{
        borderRadius: theme.border.radius.md * scale,
        backgroundColor: Color(colors.muted).alpha(0.95).string(),
        gap: theme.spaces.md * scale,
        padding: (theme.spaces.xl / 2) * scale,
      }}
    >
      <ImageWithFallback
        source={{ uri: poster ?? '' }}
        alt={person.name ?? ''}
        type={'person'}
        style={[
          {
            aspectRatio: 1 / 1,
            borderRadius: theme.border.radius.md * scale,
          },
          tw`w-full h-auto`,
        ]}
      />
      <View>
        <Text style={[tw`font-bold`, { fontSize: 16 * scale }]}>{person.name}</Text>
        {/* {person.known_for_department && <Text textColor="muted" style={{ fontSize: 12 * scale }}>{person.known_for_department}</Text>} */}
      </View>
      <Icons.app.logo color={colors.accentYellow} height={10 * scale} />
    </View>
  );
};
/* -------------------------------------------------------------------------- */

/* --------------------------------- CUSTOM --------------------------------- */
const ColorSelector = ({
  colors,
  bgColor,
  setBgColor,
}: {
  colors: string[];
  bgColor: { index: number; color: string } | null;
  setBgColor: (color: { index: number; color: string } | null) => void;
}) => {
  const { colors: colorsTheme } = useTheme();

  const renderColorItem = useCallback(
    (item: string, isActive: boolean) => (
      <View
        style={[
          {
            backgroundColor: item,
            borderColor: colorsTheme.border,
          },
          tw`w-full aspect-square rounded-full overflow-hidden border-2`,
        ]}
      />
    ),
    [colorsTheme.border],
  );

  const handleColorSelection = useCallback(
    (item: string, index: number) => {
      setBgColor({ index, color: item });
    },
    [setBgColor],
  );

  const keyExtractor = useCallback((item: string, index: number) => index.toString(), []);
  return (
    <WheelSelector
      entering={FadeInDown}
      exiting={FadeOutDown}
      data={colors}
      renderItem={renderColorItem}
      keyExtractor={keyExtractor}
      onSelectionChange={handleColorSelection}
      initialIndex={bgColor?.index ?? 0}
      enableHaptics={true}
      itemWidth={ITEM_WIDTH}
      itemSpacing={ITEM_SPACING}
      wheelAngle={0}
      wheelIntensity={0.2}
    />
  );
};

/* -------------------------------------------------------------------------- */

export const SharePerson = forwardRef<ShareViewRef, SharePersonProps>(
  ({ person, variant = 'default', isPremium, ...props }, ref) => {
    const viewShotRef = useRef<ViewShotRef>(null);
    const { height: screenHeight } = useSafeAreaFrame();
    const { colors, theme } = useTheme();
    // States
    const [poster] = useState(
      getTmdbImage({ path: person.profilePath, size: 'w780' }) || undefined,
    );
    const { palette } = useImagePalette(poster);
    const [bgColor, setBgColor] = useState<{ index: number; color: string } | null>(
      palette ? { index: 0, color: palette[0] } : null,
    );
    const [bgType] = useState<'color' | 'image'>('color');
    const [editing, setEditing] = useState(false);
    const editOptions = useMemo((): EditOption[] => {
      return [{ value: 'background', icon: ShapeVerticalRoundedBackground }];
    }, []);
    const [activeEditingOption, setActiveEditingOption] = useState(editOptions[0].value);

    useImperativeHandle(ref, () => ({
      capture: async (options): Promise<CaptureResult> => {
        if (!viewShotRef.current) throw new Error('ViewShot ref is not available');
        const uri = await viewShotRef.current.capture?.();

        return {
          sticker: uri,
          ...(bgType === 'color' && bgColor
            ? {
                backgroundTopColor: bgColor.color,
                backgroundBottomColor: bgColor.color,
              }
            : {}),
        };
      },
    }));

    const renderSticker = useCallback(
      (scale: number) => <SharePersonDefault person={person} poster={poster} scale={scale} />,
      [person, poster],
    );

    const handleEnableEditing = useCallback(() => {
      if (isPremium) {
        setEditing((v) => !v);
      } else {
        router.push('/upgrade');
      }
    }, [isPremium]);

    const EditSelectors = useMemo(() => {
      if (!editing) return null;
      return (
        <EditOptionsSelector
          editOptions={editOptions}
          activeEditingOption={activeEditingOption}
          setActiveEditingOption={setActiveEditingOption}
        />
      );
    }, [editing]);

    const EditButtons = useMemo(
      () => (
        <View style={[tw`absolute top-2 right-2 flex-row items-center`, { gap: theme.spaces.md }]}>
          <Button
            variant="muted"
            icon={editing ? Icons.Check : Icons.Edit}
            size="icon"
            style={tw`rounded-full`}
            onPress={handleEnableEditing}
          />
        </View>
      ),
      [editing, activeEditingOption, bgType, bgColor, theme],
    );

    const EditOptions = useMemo(() => {
      if (!editing) return null;
      const content = (() => {
        switch (activeEditingOption) {
          case 'background':
            if (palette) {
              return <ColorSelector colors={palette} bgColor={bgColor} setBgColor={setBgColor} />;
            }
            return null;
          default:
            return null;
        }
      })();
      return <View style={[tw`absolute w-full`, { bottom: theme.spaces.md }]}>{content}</View>;
    }, [editing, activeEditingOption, theme]);

    // useEffects
    // Resets bgColor from the async palette; bgColor stays independently user-editable afterward.
    /* eslint-disable react-hooks/set-state-in-effect */
    useEffect(() => {
      if (palette) {
        setBgColor({ index: 0, color: palette[0] });
      } else {
        setBgColor(null);
      }
    }, [palette]);
    /* eslint-enable react-hooks/set-state-in-effect */

    return (
      <View style={{ gap: theme.spaces.md }} {...props}>
        <View style={tw`items-center`}>
          <View
            style={[
              {
                aspectRatio: 9 / 16,
                paddingHorizontal: theme.spaces.horizontal,
                paddingVertical: theme.spaces.md,
                borderRadius: theme.border.radius.md,
                height: clamp(400, screenHeight * 0.7),
                backgroundColor: colors.background,
              },
              tw`relative items-center justify-center overflow-hidden`,
            ]}
          >
            {bgColor && <View style={[tw`absolute inset-0`, { backgroundColor: bgColor.color }]} />}

            <ScaledCapture
              ref={viewShotRef}
              targetWidth={SOCIAL_CARD_WIDTH}
              renderContent={renderSticker}
            />
            {EditButtons}
          </View>
          {EditOptions}
        </View>
        {EditSelectors}
      </View>
    );
  },
);
SharePerson.displayName = 'SharePerson';
