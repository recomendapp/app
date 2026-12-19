import { Text, View } from 'react-native';
import { useState } from 'react';
import Animated, {
  Extrapolation,
  SharedValue,
  interpolate,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { OnboardingData } from '../data';
import tw from '../../../lib/tw';
import { useTheme } from '../../../providers/ThemeProvider';

const ENTRANCE_OFFSET = 100;
// A fixed text block, so every step's image gets the same height.
const TEXT_LINE_HEIGHT = 28;
const TEXT_LINES = 3;
// Until an image loads and tells its own ratio, so that none of them is cropped.
const DEFAULT_IMAGE_RATIO = 1228 / 2540;

type Props = {
  index: number;
  x: SharedValue<number>;
  item: OnboardingData;
  height: number;
  contentInsets: { top: number; bottom: number };
};

const RenderItem = ({ index, x, item, height, contentInsets }: Props) => {
  const { theme, colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: SCREEN_WIDTH } = useSafeAreaFrame();

  // Rises in with a fade when it is the step ahead, settled by the time it is
  // 80% of the way in; only fades as it is left behind.
  const animatedStyle = useAnimatedStyle(() => {
    const position = x.value / SCREEN_WIDTH - index;
    return {
      opacity: interpolate(position, [-1, 0, 1], [0, 1, 0], Extrapolation.CLAMP),
      transform: [
        {
          translateY: interpolate(position, [-1, -0.2], [ENTRANCE_OFFSET, 0], Extrapolation.CLAMP),
        },
      ],
    };
  });

  // The largest frame at the screenshots' ratio that fits the room the text leaves.
  const [imageArea, setImageArea] = useState({ width: 0, height: 0 });
  const [imageRatio, setImageRatio] = useState(DEFAULT_IMAGE_RATIO);
  const imageWidth = Math.min(imageArea.width, imageArea.height * imageRatio);

  return (
    <View
      style={{
        width: SCREEN_WIDTH,
        height,
        paddingTop: contentInsets.top,
        paddingBottom: contentInsets.bottom,
        paddingLeft: insets.left + theme.spaces.horizontal,
        paddingRight: insets.right + theme.spaces.horizontal,
      }}
    >
      <Animated.View
        style={[
          tw`flex-1 w-4/5 max-w-sm self-center items-center justify-center`,
          { gap: theme.spaces.lg },
          animatedStyle,
        ]}
      >
        <View
          style={tw`flex-1 w-full items-center justify-center`}
          onLayout={(e) => setImageArea(e.nativeEvent.layout)}
        >
          {imageWidth > 0 && (
            <Image
              transition={500}
              source={item.images.dark}
              cachePolicy="disk"
              onLoad={({ source }) => {
                if (source.width && source.height) setImageRatio(source.width / source.height);
              }}
              style={[
                tw`overflow-hidden`,
                {
                  width: imageWidth,
                  height: imageWidth / imageRatio,
                  borderRadius: theme.border.radius.lg,
                },
              ]}
              contentFit="cover"
            />
          )}
        </View>
        <Text
          numberOfLines={TEXT_LINES}
          style={[
            tw`w-full text-center text-xl font-bold`,
            {
              color: colors.foreground,
              lineHeight: TEXT_LINE_HEIGHT,
              height: TEXT_LINE_HEIGHT * TEXT_LINES,
            },
          ]}
        >
          {item.text}
        </Text>
      </Animated.View>
    </View>
  );
};

export default RenderItem;
