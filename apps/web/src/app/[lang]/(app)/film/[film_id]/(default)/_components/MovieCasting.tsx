'use client';

import { Card } from '@libs/ui/components/card';
import { ScrollArea, ScrollBar } from '@libs/ui/components/scroll-area';
import { Skeleton } from '@libs/ui/components/skeleton';
import { ImageWithFallback } from '@/components/utils/ImageWithFallback';
import { Link } from '@/lib/i18n/navigation';
import { getTmdbImage } from '@/lib/tmdb/getTmdbImage';
import { movieCastingInfiniteOptions } from '@libs/query-client';
import { Movie } from '@libs/api-js';
import { useInfiniteQuery } from '@tanstack/react-query';
import { upperFirst } from 'lodash';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo } from 'react';
import { useInView } from 'react-intersection-observer';
import { Icons } from '@/config/icons';

export const MovieCasting = ({ movie }: { movie: Movie }) => {
  const t = useTranslations();

  const { ref, inView } = useInView();

  const { data, isPending, isFetchingNextPage, hasNextPage, fetchNextPage } = useInfiniteQuery(
    movieCastingInfiniteOptions({
      movieId: movie.id,
      filters: { per_page: 20 },
    }),
  );
  const casting = useMemo(() => data?.pages.flatMap((page) => page.data) ?? [], [data]);

  useEffect(() => {
    if (inView && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [inView, hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (!isPending && casting.length === 0) {
    return (
      <p className="text-justify text-muted-foreground">
        {upperFirst(t('common.messages.no_cast'))}
      </p>
    );
  }

  return (
    <ScrollArea>
      <div className="flex space-x-4 pb-4">
        {isPending
          ? Array.from({ length: 5 }).map((_, i) => (
              <Skeleton
                key={i}
                className="h-48 w-32 rounded-md"
                style={{ animationDelay: `${i * 0.12}s` }}
              />
            ))
          : casting.map(({ person, roles }) => (
              <Link
                key={person.id}
                href={{
                  pathname: `/person/${person.slug || person.id}`,
                }}
              >
                <Card className="flex flex-col gap-2 h-full w-32 p-2 hover:bg-muted-hover">
                  <div className="relative w-full aspect-3/4 rounded-md overflow-hidden">
                    <ImageWithFallback
                      src={getTmdbImage({ path: person.profilePath, size: 'w342' })}
                      alt={person.name ?? ''}
                      fill
                      className="object-cover"
                      type="person"
                      unoptimized
                    />
                  </div>
                  <div className="text-center">
                    <p className="line-clamp-2 wrap-break-word">{person.name}</p>
                    {roles && roles.length > 0 ? (
                      <p className="line-clamp-2 text-accent-yellow italic text-sm">
                        {roles.map((role) => role.character).join(', ')}
                      </p>
                    ) : null}
                  </div>
                </Card>
              </Link>
            ))}
        {isFetchingNextPage ? <Icons.loader /> : <div ref={ref} />}
      </div>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
};
