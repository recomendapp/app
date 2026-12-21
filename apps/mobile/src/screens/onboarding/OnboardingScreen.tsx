import { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, View, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedScrollHandler,
  useAnimatedRef,
  useAnimatedReaction,
  cancelAnimation,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';
import Pagination from './components/Pagination';
import CustomButton from './components/CustomButton';
import RenderItem from './components/RenderItem';
import useOnboardingData, { OnboardingData } from './data';
import { useUIStore } from '../../stores/useUIStore';
import { useAuth } from '../../providers/AuthProvider';
import { useTheme } from '../../providers/ThemeProvider';
import { withHaptic } from '../../utils/with-haptic';

const FOOTER_HEIGHT = 60;

const stepHaptic = withHaptic(() => {});

const OnboardingScreen = () => {
  const { theme, colors } = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const deferOnboarding = useUIStore((state) => state.deferOnboarding);
  const flatListRef = useAnimatedRef<FlatList<OnboardingData>>();
  const x = useSharedValue(0);
  const flatListIndex = useSharedValue(0);
  // The offset the next button is scrolling to, or -1 when the finger drives.
  const autoScrollX = useSharedValue(-1);
  const { data = [], isPending, isError } = useOnboardingData();
  const isUnavailable = isError || (!isPending && data.length === 0);

  // Offline, or nothing to show for this version: the tour waits for the next launch. Opened from
  // settings or the sign-in screen, it hands the reader back to where they were.
  useEffect(() => {
    if (!isUnavailable) return;
    if (router.canGoBack()) {
      router.back();
      return;
    }
    deferOnboarding();
    router.replace('/');
    if (!user) router.push('/auth');
  }, [isUnavailable, deferOnboarding, router, user]);
  const insets = useSafeAreaInsets();
  const { width: frameWidth, height: frameHeight } = useSafeAreaFrame();

  // The list keeps its offset when its pages change width (a sheet growing, a screen unfolding),
  // which would leave it between two steps: bring back the step that was on screen.
  const previousWidth = useRef(frameWidth);
  useEffect(() => {
    if (previousWidth.current === frameWidth) return;
    const step = Math.round(x.get() / previousWidth.current);
    previousWidth.current = frameWidth;
    cancelAnimation(autoScrollX);
    autoScrollX.set(-1);
    const offset = step * frameWidth;
    flatListRef.current?.scrollToOffset({ offset, animated: false });
    x.set(offset);
    flatListIndex.set(step);
  }, [frameWidth, x, autoScrollX, flatListIndex, flatListRef]);

  // The footer sits `gap` above the bottom edge, and each step keeps that same
  // gap above the footer and below the top edge, then centres in what is left.
  const gap = theme.spaces.vertical;
  const footerBottom = insets.bottom + gap;
  const contentInsets = {
    // Clear of the status bar where there is one, and never closer to the edge than the gap
    // where there is not.
    top: Math.max(insets.top, gap) + gap,
    bottom: footerBottom + FOOTER_HEIGHT + gap,
  };

  const onScroll = useAnimatedScrollHandler({
    // A drag takes over from the next button; paging snaps it on release.
    onBeginDrag: () => {
      cancelAnimation(autoScrollX);
      autoScrollX.set(-1);
    },
    onScroll: (event) => {
      x.set(event.contentOffset.x);
      // The step under the finger, not the last one the list settled on.
      flatListIndex.set(Math.round(event.contentOffset.x / event.layoutMeasurement.width));
    },
  });

  // On the UI thread, so a fast swipe ticks once per step crossed, as it happens.
  useAnimatedReaction(
    () => flatListIndex.get(),
    (index, previous) => {
      // The next button already ticked for its own scroll.
      if (autoScrollX.get() >= 0) return;
      if (previous !== null && index !== previous) scheduleOnRN(stepHaptic);
    },
  );

  if (isPending || isUnavailable) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator color={colors.foreground} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Animated.FlatList
        ref={flatListRef}
        onScroll={onScroll}
        data={data}
        renderItem={({ item, index }) => (
          <RenderItem
            item={item}
            index={index}
            x={x}
            height={frameHeight}
            contentInsets={contentInsets}
          />
        )}
        keyExtractor={(item) => item.key}
        getItemLayout={(_, index) => ({ length: frameWidth, offset: frameWidth * index, index })}
        scrollEventThrottle={16}
        horizontal
        bounces={false}
        pagingEnabled
        showsHorizontalScrollIndicator={false}
      />
      <View
        style={[
          styles.bottomContainer,
          {
            bottom: footerBottom,
            height: FOOTER_HEIGHT,
            paddingLeft: insets.left + theme.spaces.horizontal,
            paddingRight: insets.right + theme.spaces.horizontal,
          },
        ]}
      >
        <Pagination data={data} x={x} />
        <CustomButton
          flatListRef={flatListRef}
          flatListIndex={flatListIndex}
          autoScrollX={autoScrollX}
          x={x}
          data={data}
        />
      </View>
    </View>
  );
};

export default OnboardingScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    position: 'absolute',
    left: 0,
    right: 0,
  },
});
