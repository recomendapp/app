import { FlatList, StyleSheet, TouchableWithoutFeedback } from 'react-native';
import { useSafeAreaFrame } from 'react-native-safe-area-context';
import React, { useEffect, useState } from 'react';
import Animated, {
  AnimatedRef,
  SharedValue,
  interpolateColor,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { OnboardingData } from '../data';
import { useRouter } from 'expo-router';
import { useUIStore } from '../../../stores/useUIStore';
import { useAuth } from '../../../providers/AuthProvider';
import { useTranslations } from 'use-intl';
import { upperFirst } from 'lodash';
import tw from '../../../lib/tw';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFonts } from 'expo-font';

// A glyph in an Animated.Text: the icon component swaps its host view once its font loads,
// which leaves animated props pointing at the old one.
const CHEVRON = String.fromCodePoint(Number(Ionicons.glyphMap['chevron-forward']));

type Props = {
  data: OnboardingData[];
  flatListIndex: SharedValue<number>;
  flatListRef: AnimatedRef<FlatList<OnboardingData>>;
  x: SharedValue<number>;
};

const CustomButton = ({ data, flatListRef, flatListIndex, x }: Props) => {
  const t = useTranslations();
  const { user } = useAuth();
  const setHasOnboarded = useUIStore((state) => state.setHasOnboarded);
  const { width: SCREEN_WIDTH } = useSafeAreaFrame();
  const router = useRouter();
  const [isFinished, setIsFinished] = useState(false);
  const [isIconFontLoaded] = useFonts(Ionicons.font);

  // First launch: the guard only registers the app on the next render, so leave from an effect.
  useEffect(() => {
    if (!isFinished) return;
    router.replace('/');
    if (!user) router.push('/auth');
  }, [isFinished, router, user]);

  const inputRange = data.map((_, i) => i * SCREEN_WIDTH);
  const bgColors = data.map((d) => d.backgroundColor);
  const textColors = data.map((d) => d.textColor);

  const buttonAnimationStyle = useAnimatedStyle(() => {
    return {
      width: flatListIndex.value === data.length - 1 ? withSpring(140) : withSpring(60),
      height: 60,
    };
  });

  const arrowAnimationStyle = useAnimatedStyle(() => {
    return {
      width: 30,
      height: 30,
      opacity: flatListIndex.value === data.length - 1 ? withTiming(0) : withTiming(1),
      transform: [
        {
          translateX: flatListIndex.value === data.length - 1 ? withTiming(100) : withTiming(0),
        },
      ],
    };
  });

  const textAnimationStyle = useAnimatedStyle(() => {
    const color = interpolateColor(x.value, inputRange, bgColors);

    return {
      opacity: flatListIndex.value === data.length - 1 ? withTiming(1) : withTiming(0),
      transform: [
        {
          translateX: flatListIndex.value === data.length - 1 ? withTiming(0) : withTiming(-100),
        },
      ],
      color,
    };
  });
  const animatedColor = useAnimatedStyle(() => {
    const backgroundColor = interpolateColor(x.value, inputRange, textColors);

    return { backgroundColor };
  });
  const arrowIconAnimatedStyle = useAnimatedStyle(() => ({
    color: interpolateColor(x.value, inputRange, bgColors),
  }));

  return (
    <TouchableWithoutFeedback
      onPress={() => {
        if (flatListIndex.value < data.length - 1) {
          flatListRef.current?.scrollToIndex({ index: flatListIndex.value + 1 });
        } else {
          setHasOnboarded(true);
          if (router.canGoBack()) router.back();
          else setIsFinished(true);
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
    backgroundColor: '#1e2169',
    padding: 10,
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
});
