import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { analyticsRepository } from '../../../composition';
import type {
  Dimension,
  EventQuery,
  GroupField,
  Interval,
  StatsFilter,
} from '../../../domain/analytics/entities/Stats';

const tzOffset = () => -new Date().getTimezoneOffset();

export function useOverview(filter: StatsFilter) {
  return useQuery({
    queryKey: ['overview', filter],
    queryFn: () => analyticsRepository.overview(filter),
    placeholderData: keepPreviousData,
  });
}

export function useTimeseries(filter: StatsFilter, interval: Interval) {
  return useQuery({
    queryKey: ['timeseries', filter, interval],
    queryFn: () => analyticsRepository.timeseries(filter, interval, tzOffset()),
    placeholderData: keepPreviousData,
  });
}

/** Repartition par site ; `filter.siteId` est ignore (inutile dans la cle de cache). */
export function useSitesBreakdown(filter: StatsFilter, enabled = true) {
  const { siteId: _ignored, ...allSites } = filter;
  return useQuery({
    queryKey: ['sitesBreakdown', allSites],
    queryFn: () => analyticsRepository.sites(allSites),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useTimeseriesBySite(filter: StatsFilter, interval: Interval, enabled = true) {
  const { siteId: _ignored, ...allSites } = filter;
  return useQuery({
    queryKey: ['timeseriesBySite', allSites, interval],
    queryFn: () => analyticsRepository.timeseriesBySite(allSites, interval, tzOffset()),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useTopValues(filter: StatsFilter, dimension: Dimension, limit = 10) {
  return useQuery({
    queryKey: ['top', filter, dimension, limit],
    queryFn: () => analyticsRepository.top(filter, dimension, limit),
    placeholderData: keepPreviousData,
  });
}

export function usePropertyKeys(filter: StatsFilter, enabled = true) {
  return useQuery({
    queryKey: ['propertyKeys', filter],
    queryFn: () => analyticsRepository.propertyKeys(filter),
    enabled,
  });
}

export function usePropertyBreakdown(filter: StatsFilter, key: string | undefined, limit = 50) {
  return useQuery({
    queryKey: ['breakdown', filter, key, limit],
    queryFn: () => analyticsRepository.breakdown(filter, key as string, limit),
    enabled: !!key,
    placeholderData: keepPreviousData,
  });
}

/** Regroupement multi-champs (desactive sans champ). */
export function useGroupedStats(filter: StatsFilter, fields: GroupField[], interval: Interval, limit = 50) {
  return useQuery({
    queryKey: ['groups', filter, fields, interval, limit],
    queryFn: () => analyticsRepository.groups(filter, fields, interval, tzOffset(), limit),
    enabled: fields.length > 0,
    placeholderData: keepPreviousData,
  });
}

export function useEventStream(filter: StatsFilter, query: Omit<EventQuery, 'before'> = {}) {
  return useInfiniteQuery({
    queryKey: ['events', filter, query],
    queryFn: ({ pageParam }) =>
      analyticsRepository.events(filter, { limit: 50, ...query, before: pageParam }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

export function useEngagement(filter: StatsFilter) {
  return useQuery({
    queryKey: ['engagement', filter],
    queryFn: () => analyticsRepository.engagement(filter),
    placeholderData: keepPreviousData,
  });
}

export function useGeo(filter: StatsFilter, limit = 300) {
  return useQuery({
    queryKey: ['geo', filter, limit],
    queryFn: () => analyticsRepository.geo(filter, limit),
    placeholderData: keepPreviousData,
  });
}

/** Dernier evenement de chaque site (sidebar, centre de controle), relu chaque minute. */
export function useSiteActivity() {
  return useQuery({
    queryKey: ['activity'],
    queryFn: () => analyticsRepository.activity(),
    refetchInterval: 60_000,
  });
}

/**
 * Derniers evenements recus (flux en direct du centre de controle), relus toutes les 15 s.
 * La fenetre (24 h jusqu'a maintenant) est calculee a chaque lecture : la cle reste stable.
 */
export function useLiveEvents(siteId: string | undefined, limit = 8) {
  return useQuery({
    queryKey: ['live', siteId ?? null, limit],
    queryFn: () => {
      const now = Date.now();
      return analyticsRepository.events({ siteId, from: now - 86_400_000, to: now + 300_000 }, { limit });
    },
    refetchInterval: 15_000,
  });
}
