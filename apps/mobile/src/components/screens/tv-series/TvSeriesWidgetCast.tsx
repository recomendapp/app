import tw from '../../../lib/tw';
import { View } from 'react-native';
import { clamp, upperFirst } from 'lodash';
import { useTranslations } from 'use-intl';
import { Text } from '../../ui/text';
import { MultiRowHorizontalList } from '../../ui/MultiRowHorizontalList';
import { useMemo } from 'react';
import { CardPerson } from '../../cards/CardPerson';
import { useInfiniteQuery } from '@tanstack/react-query';
import { tvSeriesCastingInfiniteOptions } from '@libs/query-client';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../providers/ThemeProvider';

export const CAST_FILTERS = { per_page: 20 };

interface TvSeriesWidgetCastProps extends React.ComponentPropsWithoutRef<typeof View> {
  tvSeriesId: number;
}

const TvSeriesWidgetCast = ({ tvSeriesId, style }: TvSeriesWidgetCastProps) => {
  const { theme } = useTheme();
  const t = useTranslations();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useSafeAreaFrame();
  const width = useMemo(
    () => clamp(screenWidth * 0.8 - (theme.spaces.horizontal * 2 + theme.spaces.md * 2), 400),
    [screenWidth, theme],
  );

  const { data, hasNextPage, isFetchingNextPage, fetchNextPage } = useInfiniteQuery(
    tvSeriesCastingInfiniteOptions({
      tvSeriesId,
      filters: CAST_FILTERS,
    }),
  );
  const casting = useMemo(() => data?.pages.flatMap((page) => page.data) ?? [], [data]);

  if (!casting.length) return null;

  return (
    <View>
      <Text
        style={[
          tw`text-sm font-medium`,
          {
            marginLeft: insets.left + theme.spaces.horizontal,
            marginRight: insets.right + theme.spaces.horizontal,
          },
        ]}
      >
        {`${upperFirst(t('common.messages.starring'))} :`}
      </Text>
      <MultiRowHorizontalList
        data={casting}
        renderItem={(item) => <CardPerson variant="list" person={item.person} style={tw`h-12`} />}
        keyExtractor={(item) => item.personId.toString()}
        contentContainerStyle={{
          paddingLeft: insets.left + theme.spaces.horizontal,
          paddingRight: insets.right + theme.spaces.horizontal,
          gap: theme.spaces.md,
        }}
        columnStyle={{
          width: width,
          gap: theme.spaces.md,
        }}
        snapToInterval={width + theme.spaces.md}
        decelerationRate={'fast'}
        onEndReached={() => hasNextPage && !isFetchingNextPage && fetchNextPage()}
        onEndReachedThreshold={0.5}
      />
    </View>
  );
};

export default TvSeriesWidgetCast;
