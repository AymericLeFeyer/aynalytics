import { Stat } from 'vibe-design';
import type { Overview, OverviewComparison } from '../../domain/analytics/entities/Stats';
import { formatInt } from '../../shared/format';
import { Delta } from './controls';

export const KPIS: { key: keyof Overview; label: string; color: string }[] = [
  { key: 'visitors', label: 'Visiteurs uniques', color: 'var(--c-visitors)' },
  { key: 'sessions', label: 'Visites', color: 'var(--c-sessions)' },
  { key: 'screens', label: 'Pages vues', color: 'var(--c-screens)' },
  { key: 'events', label: 'Événements', color: 'var(--c-events)' },
];

/** Les 4 chiffres cles de la periode, avec la variation par rapport a la periode precedente. */
export function KpiCards({ data, loading }: { data: OverviewComparison | undefined; loading: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {KPIS.map(({ key, label, color }) => (
        <Stat
          key={key}
          label={label}
          color={color}
          value={loading && !data ? '…' : formatInt(data?.current[key] ?? 0)}
          sub={
            data ? (
              <Delta current={data.current[key]} previous={data.previous[key]} suffix="vs période préc." />
            ) : (
              ' '
            )
          }
        />
      ))}
    </div>
  );
}
