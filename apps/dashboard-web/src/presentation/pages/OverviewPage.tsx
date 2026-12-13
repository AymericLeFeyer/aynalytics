// Vue d'ensemble : chiffres cles, repartition multisite, activite, classements et dimensions.
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { PageHeader, Panel, Segmented } from 'vibe-design';
import {
  useOverview,
  useTimeseries,
  useTopValues,
} from '../../application/analytics/usecases/analyticsUseCases';
import type { Dimension } from '../../domain/analytics/entities/Stats';
import { DIMENSION_LABELS } from '../../shared/constants';
import { formatDimensionValue } from '../../shared/format';
import { TimeseriesChart } from '../components/charts';
import { FiltersBar } from '../components/FiltersBar';
import { KpiCards } from '../components/KpiCards';
import { SitesBreakdownCard, SitesTimeseriesCard } from '../components/SitesBreakdown';
import { TopTable } from '../components/TopTable';
import { useFilters } from '../hooks/useFilters';
import { useSiteNames } from '../hooks/useSiteNames';

const ACQUISITION: Dimension[] = ['source', 'referrer', 'utm_campaign', 'utm_medium'];
const LOCATION: Dimension[] = ['country', 'region', 'city', 'timezone'];
const TECH: Dimension[] = ['device', 'browser', 'os', 'screen'];
const PREFERENCES: Dimension[] = ['language', 'color_scheme', 'connection'];

/** Classement d'une famille de dimensions (acquisition, localisation…), une dimension a la fois. */
function DimensionCard({
  dimensions,
  title,
  color,
}: {
  dimensions: Dimension[];
  title: string;
  color: string;
}) {
  const { filter } = useFilters();
  const [dimension, setDimension] = useState<Dimension>(dimensions[0] as Dimension);
  const { data, isFetching } = useTopValues(filter, dimension);
  return (
    <Panel title={title} className="h-full">
      <div className="-mx-1 mb-3 overflow-x-auto px-1">
        <Segmented<Dimension>
          label={title}
          value={dimension}
          onChange={setDimension}
          options={dimensions.map((d) => ({ value: d, label: DIMENSION_LABELS[d] }))}
        />
      </div>
      <TopTable
        bare
        title={title}
        rows={data}
        loading={isFetching}
        color={color}
        valueLabel={DIMENSION_LABELS[dimension]}
        formatValue={(value) => formatDimensionValue(dimension, value)}
      />
    </Panel>
  );
}

export function OverviewPage() {
  const navigate = useNavigate();
  const { filter, interval, setSiteId } = useFilters();
  const siteName = useSiteNames();
  const allSites = !filter.siteId;
  const overview = useOverview(filter);
  const series = useTimeseries(filter, interval);
  const screens = useTopValues({ ...filter, type: 'screen' }, 'name');
  const events = useTopValues({ ...filter, type: 'event' }, 'name');
  const titles = useTopValues({ ...filter, type: 'screen' }, 'title');

  return (
    <div className="space-y-5 lg:space-y-4">
      <PageHeader
        kicker="Vue d’ensemble"
        title={allSites ? 'Tous les sites' : siteName(filter.siteId as string)}
        right={<FiltersBar />}
      />
      <KpiCards data={overview.data} loading={overview.isLoading} />

      {/* Tous les sites : d'ou vient le trafic ; un clic sur un site filtre tout le dashboard. */}
      {allSites && (
        <div className="grid gap-5 lg:gap-4 2xl:grid-cols-2 [&>*]:min-w-0">
          <SitesBreakdownCard filter={filter} onSelect={setSiteId} />
          <SitesTimeseriesCard filter={filter} interval={interval} />
        </div>
      )}

      <Panel title={allSites ? 'Activité (tous les sites)' : 'Activité'}>
        <TimeseriesChart points={series.data} interval={interval} loading={series.isFetching} height={260} />
      </Panel>

      <div className="grid gap-5 lg:gap-4 xl:grid-cols-2 [&>*]:min-w-0">
        <TopTable
          title="Écrans les plus vus"
          valueLabel="Écran"
          color="var(--c-screens)"
          rows={screens.data}
          loading={screens.isFetching}
          onSelect={(name) => navigate(`/events?type=screen&name=${encodeURIComponent(name)}`)}
        />
        <TopTable
          title="Événements"
          valueLabel="Événement"
          color="var(--c-events)"
          rows={events.data}
          loading={events.isFetching}
          onSelect={(name) => navigate(`/events?type=event&name=${encodeURIComponent(name)}`)}
        />
        <DimensionCard title="Acquisition" dimensions={ACQUISITION} color="var(--c-sessions)" />
        <DimensionCard title="Localisation" dimensions={LOCATION} color="var(--c-visitors)" />
        <DimensionCard title="Technologie" dimensions={TECH} color="var(--c-total)" />
        <DimensionCard title="Préférences" dimensions={PREFERENCES} color="var(--c-total)" />
        <TopTable
          title="Pages (titre)"
          valueLabel="Titre"
          color="var(--c-screens)"
          rows={titles.data}
          loading={titles.isFetching}
        />
      </div>
    </div>
  );
}
