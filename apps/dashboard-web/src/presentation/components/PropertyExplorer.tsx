import { HudStat, Panel } from 'vibe-design';
import {
  usePropertyBreakdown,
  usePropertyKeys,
} from '../../application/analytics/usecases/analyticsUseCases';
import type { StatsFilter } from '../../domain/analytics/entities/Stats';
import { formatInt, formatNumber } from '../../shared/format';
import { TopTable } from './TopTable';

interface Props {
  filter: StatsFilter;
  propertyKey: string | undefined;
  onKeyChange: (key: string | undefined) => void;
  onValueSelect: (value: string) => void;
}

/** Exploration des proprietes libres : repartition des valeurs + agregats si numerique. */
export function PropertyExplorer({ filter, propertyKey, onKeyChange, onValueSelect }: Props) {
  const keys = usePropertyKeys(filter);
  const breakdown = usePropertyBreakdown(filter, propertyKey);
  const numeric = breakdown.data?.numeric;
  // la cle choisie reste proposee meme si elle n'apparait plus sur la periode
  const options = keys.data ?? [];
  const known = !propertyKey || options.some((k) => k.key === propertyKey);

  return (
    <Panel title="Propriétés" className="h-full">
      <select
        aria-label="Propriété"
        className="mb-3 w-full text-[13px]"
        value={propertyKey ?? ''}
        onChange={(e) => onKeyChange(e.target.value || undefined)}
      >
        <option value="">{keys.isLoading ? 'Chargement…' : 'Choisir une propriété'}</option>
        {!known && <option value={propertyKey}>{propertyKey}</option>}
        {options.map((k) => (
          <option key={k.key} value={k.key}>
            {k.key} ({formatInt(k.count)})
          </option>
        ))}
      </select>
      {!propertyKey ? (
        <p className="py-6 text-center text-sm text-muted">
          {keys.data?.length ? 'Choisis une propriété à analyser.' : 'Aucune propriété sur la période.'}
        </p>
      ) : (
        <div className="space-y-3">
          {numeric && (
            <div className="grid grid-cols-2 gap-3 rounded-md border border-line-soft bg-panel-2/50 p-3 sm:grid-cols-4">
              {(
                [
                  ['Somme', numeric.sum],
                  ['Moyenne', numeric.avg],
                  ['Min', numeric.min],
                  ['Max', numeric.max],
                ] as const
              ).map(([label, value]) => (
                <HudStat key={label} label={label} value={formatNumber(value)} color="var(--c-events)" />
              ))}
            </div>
          )}
          <div className="label !text-[9.5px]">Valeurs de « {propertyKey} » · clic = filtrer le flux</div>
          <TopTable
            bare
            title={propertyKey}
            color="var(--c-events)"
            rows={breakdown.data?.rows}
            loading={breakdown.isFetching}
            onSelect={onValueSelect}
          />
        </div>
      )}
    </Panel>
  );
}
