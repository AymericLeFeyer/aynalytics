import type { Dimension } from '../domain/analytics/entities/Stats';

export type RangePreset = '24h' | '7d' | '30d' | '90d' | '365d';

export const RANGE_PRESETS: { value: RangePreset; label: string; short: string }[] = [
  { value: '24h', label: '24 heures', short: '24 H' },
  { value: '7d', label: '7 jours', short: '7 J' },
  { value: '30d', label: '30 jours', short: '30 J' },
  { value: '90d', label: '90 jours', short: '90 J' },
  { value: '365d', label: '12 mois', short: '12 M' },
];

export const DIMENSION_LABELS: Record<Dimension, string> = {
  site: 'Site',
  name: 'Nom',
  path: 'Page',
  source: 'Source',
  referrer: 'Référent',
  utm_source: 'utm_source',
  utm_medium: 'utm_medium',
  utm_campaign: 'Campagne',
  browser: 'Navigateur',
  os: 'Système',
  device: 'Appareil',
  language: 'Langue',
  title: 'Titre',
  country: 'Pays',
  region: 'Région',
  city: 'Ville',
  timezone: 'Fuseau',
  screen: 'Écran',
  color_scheme: 'Thème',
  connection: 'Réseau',
};
