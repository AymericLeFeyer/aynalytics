import type { AnalyticsRepository, SiteActivity } from '@aynalytics/core';

/** Etat de la collecte : dernier evenement de chaque site et volume des dernieres 24 h. */
export class GetSiteActivity {
  constructor(
    private readonly analytics: AnalyticsRepository,
    private readonly now: () => number = Date.now,
  ) {}

  execute(): SiteActivity[] {
    return this.analytics.activity(this.now() - 86_400_000);
  }
}
