import type { EventType } from '../../events/entities/TrackedEvent';

export interface StatsFilter {
  /** Absent = tous les sites. */
  siteId?: string;
  from: number;
  to: number;
  type?: EventType;
  name?: string;
  source?: string;
  path?: string;
}

export interface Overview {
  total: number;
  screens: number;
  events: number;
  visitors: number;
  sessions: number;
}

/** Vue d'ensemble d'un site (repartition multisite). */
export interface SiteOverview extends Overview {
  siteId: string;
}

export type Interval = 'hour' | 'day';
export const INTERVAL_MS: Record<Interval, number> = { hour: 3_600_000, day: 86_400_000 };

export interface TimeseriesPoint {
  bucket: number;
  count: number;
  visitors: number;
}

/** Serie temporelle d'un site (meme bornes et buckets que `timeseries`). */
export interface SiteTimeseries {
  siteId: string;
  points: TimeseriesPoint[];
}

/**
 * Dimensions groupables -> expression SQL (alias `e`). Whitelist : l'expression vient
 * exclusivement de cette table, jamais de l'entree utilisateur.
 */
export const DIMENSIONS = {
  site: 'e.site_id',
  name: 'e.name',
  path: 'e.path',
  title: 'e.title',
  source: 'e.source',
  referrer: 'e.referrer_host',
  utm_source: 'e.utm_source',
  utm_medium: 'e.utm_medium',
  utm_campaign: 'e.utm_campaign',
  browser: 'e.browser',
  os: 'e.os',
  device: 'e.device',
  language: 'e.language',
  country: 'e.country',
  region: 'e.region',
  city: 'e.city',
  timezone: 'e.timezone',
  screen:
    "CASE WHEN e.screen_width IS NULL THEN NULL ELSE e.screen_width || 'x' || COALESCE(e.screen_height, '?') END",
  color_scheme: 'e.color_scheme',
  connection: 'e.connection',
} as const;
export type Dimension = keyof typeof DIMENSIONS;
export const DIMENSION_KEYS = Object.keys(DIMENSIONS) as Dimension[];

export interface TopRow {
  value: string;
  count: number;
  visitors: number;
}

export interface PropertyKeyRow {
  key: string;
  count: number;
}

export interface NumericSummary {
  count: number;
  sum: number;
  avg: number;
  min: number;
  max: number;
}

export interface PropertyBreakdown {
  rows: TopRow[];
  /** Renseigne si la propriete contient des valeurs numeriques (ex : prix). */
  numeric: NumericSummary | null;
}

/** Champ de regroupement : dimension whitelistee ou cle de propriete libre. */
export type GroupField = { dimension: Dimension } | { property: string };

export const MAX_GROUP_FIELDS = 4;

export interface GroupQuery {
  fields: GroupField[];
  limit: number;
  interval: Interval;
  tzOffsetMinutes: number;
}

/** Combinaison de valeurs (meme ordre que `fields`), `(aucun)` si absente. */
export interface GroupRow {
  values: string[];
  count: number;
  visitors: number;
  firstTs: number;
  lastTs: number;
  /** Serie temporelle du groupe (trous remplis a 0). */
  points: TimeseriesPoint[];
}

export interface EventListQuery {
  limit: number;
  /** Pagination par curseur : id strictement inferieur. */
  before?: number;
  propKey?: string;
  propValue?: string;
}

/** Engagement des visites (sessions du SDK ; les envois serveur sans session ne comptent pas). */
export interface Engagement {
  /** Visites (sessions distinctes). */
  sessions: number;
  /** Visites avec au moins 2 ecrans vus (non-rebond). */
  multiPage: number;
  /** Visites avec au moins un evenement (clic sortant ou evenement libre). */
  converted: number;
  /** Visites avec au moins un clic sortant (`outbound_click`). */
  withOutbound: number;
  /** Nombre total de clics sortants. */
  outboundClicks: number;
}

/** Visites localisees : une ligne par site, pays et ville, coordonnees moyennes de la ville (si connues). */
export interface GeoRow {
  siteId: string;
  country: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  visitors: number;
  count: number;
  lastTs: number;
}

/** Etat de la collecte d'un site : dernier evenement recu et volume recent, quelle que soit la periode. */
export interface SiteActivity {
  siteId: string;
  lastTs: number | null;
  recent: number;
}
