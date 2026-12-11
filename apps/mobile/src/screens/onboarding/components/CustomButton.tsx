import { FlatList, StyleSheet, TouchableWithoutFeedback } from 'react-native';
import { useEffect, useState } from 'react';
import { useSafeAreaFrame } from 'react-native-safe-area-context';
import Animated, {
  AnimatedRef,
  Easing,
  SharedValue,
  interpolateColor,
  scrollTo,
  useAnimatedReaction,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';
import { useRouter } from 'expo-router';
import { useTranslations } from 'use-intl';
import { upperFirst } from 'lodash';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFonts } from 'expo-font';
import { ImpactFeedbackStyle } from 'expo-haptics';
import { OnboardingData } from '../data';
import { useUIStore } from '../../../stores/useUIStore';
import { useAuth } from '../../../providers/AuthProvider';
import { useTheme } from '../../../providers/ThemeProvider';
import { withHaptic } from '../../../utils/with-haptic';
import tw from '../../../lib/tw';

const STEP_SCROLL_DURATION = 600;

// A glyph in an Animated.Text: the icon component swaps its host view once its font loads,
// which leaves animated props pointing at the old one.
const CHEVRON = String.fromCodePoint(Number(Ionicons.glyphMap['chevron-forward']));

type Props = {
  data: OnboardingData[];
  flatListIndex: SharedValue<number>;
  flatListRef: AnimatedRef<FlatList<OnboardingData>>;
  autoScrollX: SharedValue<number>;
  x: SharedValue<number>;
};

const CustomButton = ({ data, flatListRef, autoScrollX, flatListIndex, x }: Props) => {
  const { width: SCREEN_WIDTH } = useSafeAreaFrame();
  const t = useTranslations();
  const { colors } = useTheme();
  const { user } = useAuth();
  const setHasOnboarded = useUIStore((state) => state.setHasOnboarded);
  const router = useRouter();
  const [isFinished, setIsFinished] = useState(false);
  const [isIconFontLoaded] = useFonts(Ionicons.font);

  // First launch: the guard only registers the app on the next render, so leave from an effect.
  useEffect(() => {
    if (!isFinished) return;
    router.replace('/');
    if (!user) router.push('/auth');
  }, [isFinished, router, user]);

  // scrollToIndex has no duration, so the button drives the offset itself.
  useAnimatedReaction(
    () => autoScrollX.value,
    (offset) => {
      if (offset >= 0) scrollTo(flatListRef, offset, 0, false);
    },
  );
  const goToNextStep = withHaptic(() => {
    scheduleOnUI(() => {
      'worklet';
      const target = (flatListIndex.get() + 1) * SCREEN_WIDTH;
      autoScrollX.set(x.get());
      autoScrollX.set(
        withTiming(
          target,
          { duration: STEP_SCROLL_DURATION, easing: Easing.inOut(Easing.cubic) },
          () => {
            autoScrollX.set(-1);
          },
        ),
      );
    });
  });

  const finish = withHaptic(() => {
    setHasOnboarded(true);
    if (router.canGoBack()) router.back();
    else setIsFinished(true);
  }, ImpactFeedbackStyle.Medium);

  // Turns to the accent as the last step slides in.
  const colorRange = [
    Math.max(0, data.length - 2) * SCREEN_WIDTH,
    (data.length - 1) * SCREEN_WIDTH,
  ];
  const backgroundColors = [colors.foreground, colors.primary];
  const contentColors = [colors.background, colors.primaryForeground];

  const buttonAnimationStyle = useAnimatedStyle(() => ({
    width: flatListIndex.value === data.length - 1 ? withSpring(140) : withSpring(60),
    height: 60,
  }));

  const arrowAnimationStyle = useAnimatedStyle(() => ({
    width: 30,
    height: 30,
    opacity: flatListIndex.value === data.length - 1 ? withTiming(0) : withTiming(1),
    transform: [
      {
        translateX: flatListIndex.value === data.length - 1 ? withTiming(100) : withTiming(0),
      },
    ],
  }));

  const textAnimationStyle = useAnimatedStyle(() => ({
    opacity: flatListIndex.value === data.length - 1 ? withTiming(1) : withTiming(0),
    transform: [
      {
        translateX: flatListIndex.value === data.length - 1 ? withTiming(0) : withTiming(-100),
      },
    ],
    color: interpolateColor(x.value, colorRange, contentColors),
  }));

  const animatedColor = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(x.value, colorRange, backgroundColors),
  }));

  const arrowIconAnimatedStyle = useAnimatedStyle(() => ({
    color: interpolateColor(x.value, colorRange, contentColors),
  }));

  return (
    <TouchableWithoutFeedback
      onPress={() => {
        if (flatListIndex.value < data.length - 1) {
          goToNextStep();
        } else {
          finish();
        }
      }}
    >
      <Animated.View style={[styles.container, buttonAnimationStyle, animatedColor]}>
        <Animated.Text style={[tw`absolute font-semibold`, textAnimationStyle]}>
          {upperFirst(t('common.messages.get_started'))}
        </Animated.Text>
        <Animated.View style={[tw`absolute`, arrowAnimationStyle]}>
          {isIconFontLoaded && (
            <Animated.Text
              allowFontScaling={false}
              style={[
                { fontFamily: Ionicons.getFontFamily(), fontSize: 30, lineHeight: 30 },
                arrowIconAnimatedStyle,
              ]}
            >
              {CHEVRON}
            </Animated.Text>
          )}
        </Animated.View>
      </Animated.View>
    </TouchableWithoutFeedback>
  );
};

export default CustomButton;

const styles = StyleSheet.create({
  container: {
    padding: 10,
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
});
