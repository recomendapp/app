import { StyleSheet } from 'react-native';
import { useSafeAreaFrame } from 'react-native-safe-area-context';
import Animated, {
  Extrapolation,
  SharedValue,
  interpolate,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { useTheme } from '../../../providers/ThemeProvider';

type Props = {
  index: number;
  x: SharedValue<number>;
};

const Dot = ({ index, x }: Props) => {
  const { colors } = useTheme();
  const { width: SCREEN_WIDTH } = useSafeAreaFrame();

  const animatedDotStyle = useAnimatedStyle(() => {
    const inputRange = [
      (index - 1) * SCREEN_WIDTH,
      index * SCREEN_WIDTH,
      (index + 1) * SCREEN_WIDTH,
    ];
    return {
      width: interpolate(x.value, inputRange, [10, 20, 10], Extrapolation.CLAMP),
      opacity: interpolate(x.value, inputRange, [0.5, 1, 0.5], Extrapolation.CLAMP),
    };
  });

  return (
    <Animated.View
      style={[styles.dots, { backgroundColor: colors.foreground }, animatedDotStyle]}
    />
  );
};

export default Dot;

const styles = StyleSheet.create({
  dots: {
    height: 10,
    marginHorizontal: 3,
    borderRadius: 5,
  },
});
