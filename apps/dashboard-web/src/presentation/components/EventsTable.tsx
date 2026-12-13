import type { ReactNode } from 'react';
import { Panel } from 'vibe-design';
import { useEventStream } from '../../application/analytics/usecases/analyticsUseCases';
import type { EventQuery, StatsFilter, TrackedEvent } from '../../domain/analytics/entities/Stats';
import { formatCountry, formatDateTime, formatDimensionValue } from '../../shared/format';
import { useSiteNames } from '../hooks/useSiteNames';
import { DataTable } from './controls';

const compact = (properties: TrackedEvent['properties']): string => {
  const text = JSON.stringify(properties);
  return text === '{}' ? '' : text;
};

function Item({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? 'sm:col-span-2' : undefined}>
      <dt className="label !text-[9px]">{label}</dt>
      <dd className="mt-0.5 break-words text-[12.5px] text-text/90">{children || '-'}</dd>
    </div>
  );
}

const Json = ({ value }: { value: unknown }) => (
  <pre className="mt-0.5 overflow-x-auto whitespace-pre-wrap break-all rounded bg-panel-2 p-2 font-mono text-[11.5px] text-text/85">
    {JSON.stringify(value, null, 2)}
  </pre>
);

/** Le detail d'un evenement : proprietes, page, provenance, environnement, localisation, contexte navigateur. */
export function EventDetails({ event }: { event: TrackedEvent }) {
  const utm = Object.entries(event.utm)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}=${v}`)
    .join(' · ');
  return (
    <dl className="grid gap-x-6 gap-y-3 rounded-md border border-line-soft bg-panel-2/40 p-3 sm:grid-cols-2">
      <Item label="Propriétés" wide>
        <Json value={event.properties} />
      </Item>
      <Item label="URL">{event.url}</Item>
      <Item label="Référent">{event.referrer}</Item>
      <Item label="UTM">{utm}</Item>
      <Item label="Utilisateur">{event.userId ?? event.anonymousId}</Item>
      <Item label="Session">{event.sessionId}</Item>
      <Item label="Environnement">
        {[event.device, event.os, event.browser, event.language].filter(Boolean).join(' · ')}
      </Item>
      <Item label="Titre">{event.title}</Item>
      <Item label="Localisation">
        {[event.city, event.region, event.country && formatCountry(event.country)].filter(Boolean).join(', ')}
        {event.timezone && <span className="text-muted"> ({event.timezone})</span>}
      </Item>
      <Item label="Affichage">
        {[
          event.screenWidth && `écran ${event.screenWidth}x${event.screenHeight ?? '?'}`,
          event.viewportWidth && `fenêtre ${event.viewportWidth}x${event.viewportHeight ?? '?'}`,
          event.pixelRatio && `x${event.pixelRatio}`,
          event.colorScheme && formatDimensionValue('color_scheme', event.colorScheme),
        ]
          .filter(Boolean)
          .join(' · ')}
      </Item>
      <Item label="Réseau">{event.connection}</Item>
      <Item label="Contexte navigateur" wide>
        <Json value={event.context} />
      </Item>
    </dl>
  );
}

export function TypeChip({ type }: { type: TrackedEvent['type'] }) {
  return type === 'screen' ? (
    <span className="chip border-screens/50 text-screens">écran</span>
  ) : (
    <span className="chip border-events/50 text-events">event</span>
  );
}

interface Props {
  filter: StatsFilter;
  query?: Omit<EventQuery, 'before'>;
  title?: string;
}

/** Flux brut pagine (curseur), ligne depliee = detail complet de l'evenement. */
export function EventsTable({ filter, query, title = 'Flux brut' }: Props) {
  const stream = useEventStream(filter, query);
  const rows = stream.data?.pages.flatMap((page) => page.items);
  const siteName = useSiteNames();

  return (
    <Panel title={title}>
      <DataTable<TrackedEvent>
        rows={rows}
        loading={stream.isLoading}
        rowKey={(e) => e.id}
        empty="Aucun événement"
        minWidth={900}
        expand={(event) => <EventDetails event={event} />}
        columns={[
          {
            key: 'ts',
            title: 'Date',
            className: 'num whitespace-nowrap text-muted',
            render: (e) => formatDateTime(e.ts),
          },
          // Colonne Site seulement en vue « Tous les sites ».
          ...(filter.siteId
            ? []
            : [
                {
                  key: 'site',
                  title: 'Site',
                  className: 'max-w-[140px]',
                  render: (e: TrackedEvent) => <div className="truncate">{siteName(e.siteId)}</div>,
                },
              ]),
          { key: 'type', title: 'Type', render: (e) => <TypeChip type={e.type} /> },
          {
            key: 'name',
            title: 'Nom',
            className: 'max-w-[200px]',
            render: (e) => (
              <div className="truncate font-medium" title={e.name}>
                {e.name}
              </div>
            ),
          },
          {
            key: 'props',
            title: 'Propriétés',
            className: 'max-w-[260px]',
            render: (e) => (
              <code
                className="block truncate font-mono text-[11.5px] text-muted"
                title={compact(e.properties)}
              >
                {compact(e.properties)}
              </code>
            ),
          },
          {
            key: 'source',
            title: 'Source',
            className: 'max-w-[130px]',
            render: (e) => <div className="truncate">{e.source}</div>,
          },
          {
            key: 'path',
            title: 'Page',
            className: 'max-w-[160px]',
            render: (e) => (
              <div className="truncate" title={e.path ?? ''}>
                {e.path}
              </div>
            ),
          },
        ]}
      />
      {stream.hasNextPage && (
        <div className="pt-3 text-center">
          <button
            type="button"
            className="btn"
            disabled={stream.isFetchingNextPage}
            onClick={() => void stream.fetchNextPage()}
          >
            {stream.isFetchingNextPage ? 'Chargement…' : 'Charger plus'}
          </button>
        </div>
      )}
    </Panel>
  );
}
