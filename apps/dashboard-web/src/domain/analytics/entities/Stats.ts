export type EventType = 'screen' | 'event';
export type Interval = 'hour' | 'day';
export type Dimension =
  | 'site'
  | 'name'
  | 'path'
  | 'source'
  | 'referrer'
  | 'utm_source'
  | 'utm_medium'
  | 'utm_campaign'
  | 'browser'
  | 'os'
  | 'device'
  | 'language'
  | 'title'
  | 'country'
  | 'region'
  | 'city'
  | 'timezone'
  | 'screen'
  | 'color_scheme'
  | 'connection';

export interface StatsFilter {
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

export interface OverviewComparison {
  current: Overview;
  previous: Overview;
}

export interface SiteOverview extends Overview {
  siteId: string;
}

/** Repartition par site de la periode et de la periode precedente de meme duree. */
export interface SitesBreakdown {
  current: SiteOverview[];
  previous: SiteOverview[];
}

export interface SiteTimeseries {
  siteId: string;
  points: TimeseriesPoint[];
}

export interface TimeseriesPoint {
  bucket: number;
  count: number;
  visitors: number;
}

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
  numeric: NumericSummary | null;
}

/** Champ de regroupement : dimension ou `prop:<cle>` (propriete libre). */
export type GroupField = Dimension | `prop:${string}`;
export const MAX_GROUP_FIELDS = 4;

/** `values` dans l'ordre des champs demandes, `(aucun)` si absente. */
export interface GroupRow {
  values: string[];
  count: number;
  visitors: number;
  firstTs: number;
  lastTs: number;
  points: TimeseriesPoint[];
}

export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

export interface TrackedEvent {
  id: number;
  siteId: string;
  type: EventType;
  name: string;
  properties: Record<string, JsonValue>;
  ts: number;
  sessionId: string | null;
  anonymousId: string | null;
  userId: string | null;
  url: string | null;
  path: string | null;
  referrer: string | null;
  source: string;
  utm: Record<'source' | 'medium' | 'campaign' | 'term' | 'content', string | null>;
  browser: string | null;
  os: string | null;
  device: string | null;
  language: string | null;
  screenWidth: number | null;
  title: string | null;
  country: string | null;
  region: string | null;
  city: string | null;
  timezone: string | null;
  screenHeight: number | null;
  viewportWidth: number | null;
  viewportHeight: number | null;
  pixelRatio: number | null;
  colorScheme: string | null;
  connection: string | null;
  context: Record<string, JsonValue>;
}

export interface EventQuery {
  limit?: number;
  before?: number;
  propKey?: string;
  propValue?: string;
}

export interface EventPage {
  items: TrackedEvent[];
  nextCursor: number | null;
}

/** Engagement des visites (sessions du SDK). */
export interface Engagement {
  sessions: number;
  /** Visites avec au moins 2 ecrans vus (non-rebond). */
  multiPage: number;
  /** Visites avec au moins un evenement (clic sortant ou evenement libre). */
  converted: number;
  /** Visites avec au moins un clic sortant. */
  withOutbound: number;
  outboundClicks: number;
}

export interface EngagementComparison {
  current: Engagement;
  previous: Engagement;
}

/** Visites par site, pays et ville ; coordonnees de la ville si la geolocalisation est en mode `city`. */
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

/** Collecte d'un site : dernier evenement (toutes periodes) et volume des dernieres 24 h. */
export interface SiteActivity {
  siteId: string;
  lastTs: number | null;
  recent: number;
}
