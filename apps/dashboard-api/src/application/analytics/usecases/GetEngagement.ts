import type { AnalyticsRepository, Engagement, StatsFilter } from '@aynalytics/core';

/** Engagement des visites de la periode + periode precedente de meme duree. */
export class GetEngagement {
  constructor(private readonly analytics: AnalyticsRepository) {}

  execute(filter: StatsFilter): { current: Engagement; previous: Engagement } {
    const span = filter.to - filter.from;
    return {
      current: this.analytics.engagement(filter),
      previous: this.analytics.engagement({ ...filter, from: filter.from - span, to: filter.from }),
    };
  }
}
