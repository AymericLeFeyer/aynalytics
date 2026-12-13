// Explorateur : evenements ou ecrans, proprietes libres, repartition par site, regroupement et flux brut.
import { X } from 'lucide-react';
import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { PageHeader, Panel, Segmented } from 'vibe-design';
import {
  useOverview,
  useTimeseries,
  useTopValues,
} from '../../application/analytics/usecases/analyticsUseCases';
import type { EventType, GroupField, StatsFilter } from '../../domain/analytics/entities/Stats';
import { formatInt } from '../../shared/format';
import { TimeseriesChart } from '../components/charts';
import { EventsTable } from '../components/EventsTable';
import { FiltersBar } from '../components/FiltersBar';
import { GroupedStatsCard } from '../components/GroupedStatsCard';
import { KpiCards } from '../components/KpiCards';
import { PropertyExplorer } from '../components/PropertyExplorer';
import { TopTable } from '../components/TopTable';
import { useFilters } from '../hooks/useFilters';
import { useSiteColors, useSiteNames } from '../hooks/useSiteNames';

/** Etat de l'explorateur dans l'URL : partageable et compatible bouton retour. */
function useExplorerParams() {
  const [params, setParams] = useSearchParams();
  const set = (patch: Record<string, string | string[] | undefined>) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const [key, value] of Object.entries(patch)) {
        next.delete(key);
        if (Array.isArray(value)) value.forEach((v) => next.append(key, v));
        else if (value) next.set(key, value);
      }
      return next;
    });
  const groups = params.getAll('group');
  return {
    type: (params.get('type') as EventType | null) ?? 'event',
    name: params.get('name') ?? undefined,
    key: params.get('key') ?? undefined,
    value: params.get('value') ?? undefined,
    // Chaine stable pour la memoisation : getAll renvoie un nouveau tableau a chaque rendu.
    groupKey: groups.join('\u0000'),
    set,
  };
}

export function EventsPage() {
  const { filter: base, interval, setSiteId } = useFilters();
  const siteName = useSiteNames();
  const siteColor = useSiteColors();
  const { type, name, key, value, groupKey, set } = useExplorerParams();
  const groupFields = useMemo(() => (groupKey ? (groupKey.split('\u0000') as GroupField[]) : []), [groupKey]);

  const typeFilter = useMemo<StatsFilter>(() => ({ ...base, type }), [base, type]);
  const filter = useMemo<StatsFilter>(() => ({ ...typeFilter, name }), [typeFilter, name]);
  const names = useTopValues(typeFilter, 'name', 100);
  const overview = useOverview(filter);
  const series = useTimeseries(filter, interval);
  const bySite = useTopValues(filter, 'site', 50);
  const known = !name || (names.data ?? []).some((r) => r.value === name);

  return (
    <div className="space-y-5 lg:space-y-4">
      <PageHeader
        kicker="Explorer"
        title={name ?? (type === 'event' ? 'Événements' : 'Écrans')}
        right={<FiltersBar />}
      />

      <Panel>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented<EventType>
            label="Type"
            size="md"
            value={type}
            onChange={(v) => set({ type: v, name: undefined, key: undefined, value: undefined })}
            options={[
              { value: 'event', label: 'Événements' },
              { value: 'screen', label: 'Écrans' },
            ]}
          />
          <select
            aria-label={type === 'event' ? 'Événement' : 'Écran'}
            className="min-w-0 flex-1 text-[13px] sm:max-w-[360px]"
            value={name ?? ''}
            onChange={(e) => set({ name: e.target.value || undefined, key: undefined, value: undefined })}
          >
            <option value="">{type === 'event' ? 'Tous les événements' : 'Tous les écrans'}</option>
            {!known && name && <option value={name}>{name}</option>}
            {(names.data ?? []).map((row) => (
              <option key={row.value} value={row.value}>
                {row.value} ({formatInt(row.count)})
              </option>
            ))}
          </select>
          {key && value !== undefined && (
            <span className="chip border-hud/40 bg-hud/10 !text-[12px] text-hud">
              {key} = {value}
              <button
                type="button"
                aria-label="Retirer le filtre de propriété"
                className="text-hud/70 hover:text-text"
                onClick={() => set({ value: undefined })}
              >
                <X size={12} />
              </button>
            </span>
          )}
        </div>
      </Panel>

      <KpiCards data={overview.data} loading={overview.isLoading} />

      <div className="grid gap-5 lg:gap-4 xl:grid-cols-[1.4fr_1fr] [&>*]:min-w-0">
        <Panel title={name ?? (type === 'event' ? 'Tous les événements' : 'Tous les écrans')}>
          <TimeseriesChart
            points={series.data}
            interval={interval}
            loading={series.isFetching}
            height={260}
          />
        </Panel>
        <PropertyExplorer
          filter={filter}
          propertyKey={key}
          onKeyChange={(k) => set({ key: k, value: undefined })}
          onValueSelect={(v) => set({ value: v })}
        />
      </div>

      {/* Tous les sites : quel site genere cet evenement ; un clic filtre sur ce site. */}
      {!base.siteId && (
        <TopTable
          title="Par site"
          valueLabel="Site"
          rows={bySite.data}
          loading={bySite.isFetching}
          formatValue={siteName}
          color={bySite.data?.length === 1 ? siteColor(bySite.data[0]?.value ?? '') : 'var(--c-visitors)'}
          onSelect={setSiteId}
        />
      )}

      <GroupedStatsCard
        filter={filter}
        fields={groupFields}
        onFieldsChange={(fields) => set({ group: fields })}
      />

      <EventsTable
        filter={filter}
        query={key && value !== undefined ? { propKey: key, propValue: value } : {}}
      />
    </div>
  );
}
