import { useMemo, useState } from 'react';
import { Panel, Segmented } from 'vibe-design';
import {
  useSitesBreakdown,
  useTimeseriesBySite,
} from '../../application/analytics/usecases/analyticsUseCases';
import type { Interval, Overview, SiteOverview, StatsFilter } from '../../domain/analytics/entities/Stats';
import { formatInt } from '../../shared/format';
import { useSiteColors, useSiteNames } from '../hooks/useSiteNames';
import { LineChart } from './charts';
import { DataTable, Delta, ShareBar } from './controls';

type Metric = Exclude<keyof Overview, 'total'>;

const METRICS: { value: Metric; label: string }[] = [
  { value: 'visitors', label: 'Visiteurs' },
  { value: 'sessions', label: 'Visites' },
  { value: 'screens', label: 'Pages vues' },
  { value: 'events', label: 'Événements' },
];

interface BreakdownProps {
  filter: StatsFilter;
  /** Clic sur un site : bascule le dashboard sur ce site. */
  onSelect: (siteId: string) => void;
}

/** Tableau de repartition par site : part de chaque site, chiffres cles et variation. */
export function SitesBreakdownCard({ filter, onSelect }: BreakdownProps) {
  const [metric, setMetric] = useState<Metric>('visitors');
  const siteName = useSiteNames();
  const siteColor = useSiteColors();
  const { data, isFetching } = useSitesBreakdown(filter);

  const previous = useMemo(() => new Map((data?.previous ?? []).map((site) => [site.siteId, site])), [data]);
  const rows = useMemo(
    () => [...(data?.current ?? [])].sort((a, b) => b[metric] - a[metric]),
    [data, metric],
  );
  const total = rows.reduce((sum, site) => sum + site[metric], 0);
  const label = METRICS.find((m) => m.value === metric)?.label.toLowerCase();

  return (
    <Panel title="Répartition par site" className="h-full">
      <div className="-mx-1 mb-3 overflow-x-auto px-1">
        <Segmented<Metric> label="Mesure" value={metric} onChange={setMetric} options={METRICS} />
      </div>
      <DataTable<SiteOverview>
        rows={data ? rows : undefined}
        loading={isFetching}
        rowKey={(r) => r.siteId}
        onRowClick={(r) => onSelect(r.siteId)}
        empty="Aucune donnée sur la période"
        minWidth={520}
        columns={[
          {
            key: 'site',
            title: 'Site',
            className: 'w-full max-w-0 min-w-[140px]',
            render: (row) => {
              const share = total > 0 ? row[metric] / total : 0;
              return (
                <>
                  <div className="flex items-center gap-2">
                    <span className="truncate font-semibold">{siteName(row.siteId)}</span>
                    <span className="num ml-auto text-xs text-muted">
                      {(share * 100).toFixed(share < 0.1 ? 1 : 0)} %
                    </span>
                  </div>
                  <ShareBar value={share} color={siteColor(row.siteId)} />
                </>
              );
            },
          },
          ...METRICS.map(({ value, label: title }) => ({
            key: value,
            title,
            align: 'right' as const,
            render: (row: SiteOverview) => (
              <span className={value === metric ? 'font-semibold text-text' : 'text-text/75'}>
                {formatInt(row[value])}
              </span>
            ),
          })),
          {
            key: 'delta',
            title: <span title={`Variation des ${label} par rapport à la période précédente`}>Évol.</span>,
            align: 'right',
            render: (row) => <Delta current={row[metric]} previous={previous.get(row.siteId)?.[metric]} />,
          },
        ]}
      />
    </Panel>
  );
}

type SeriesMetric = 'visitors' | 'count';

/** Une courbe par site, pour comparer leur activite dans le temps. */
export function SitesTimeseriesCard({ filter, interval }: { filter: StatsFilter; interval: Interval }) {
  const [metric, setMetric] = useState<SeriesMetric>('visitors');
  const siteName = useSiteNames();
  const siteColor = useSiteColors();
  const { data: series, isFetching } = useTimeseriesBySite(filter, interval);

  return (
    <Panel
      title="Activité par site"
      className="h-full"
      right={
        <Segmented<SeriesMetric>
          label="Mesure"
          value={metric}
          onChange={setMetric}
          options={[
            { value: 'visitors', label: 'Visiteurs' },
            { value: 'count', label: 'Total' },
          ]}
        />
      }
    >
      <LineChart
        loading={isFetching}
        interval={interval}
        buckets={series ? (series[0]?.points.map((p) => p.bucket) ?? []) : undefined}
        series={(series ?? []).map(({ siteId, points }) => ({
          key: siteId,
          label: siteName(siteId),
          color: siteColor(siteId),
          values: points.map((p) => p[metric]),
        }))}
      />
    </Panel>
  );
}
