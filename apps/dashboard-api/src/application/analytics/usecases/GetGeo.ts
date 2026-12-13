import type { AnalyticsRepository, GeoRow, StatsFilter } from '@aynalytics/core';

/** Visites par site, pays et ville (coordonnees de la ville si la geolocalisation est en mode `city`). */
export class GetGeo {
  constructor(private readonly analytics: AnalyticsRepository) {}

  execute(filter: StatsFilter, limit: number): GeoRow[] {
    return this.analytics.geo(filter, limit);
  }
}
