import { X } from 'lucide-react';
import { Panel } from 'vibe-design';
import { useGroupedStats, usePropertyKeys } from '../../application/analytics/usecases/analyticsUseCases';
import type { Dimension, GroupField, GroupRow, StatsFilter } from '../../domain/analytics/entities/Stats';
import { MAX_GROUP_FIELDS } from '../../domain/analytics/entities/Stats';
import { DIMENSION_LABELS } from '../../shared/constants';
import { formatDateTime, formatDimensionValue, formatInt } from '../../shared/format';
import { useFilters } from '../hooks/useFilters';
import { useSiteNames } from '../hooks/useSiteNames';
import { TimeseriesChart } from './charts';
import { DataTable } from './controls';

/** Dimensions proposees au regroupement (le nom est deja filtre par la page). */
const GROUP_DIMENSIONS: Dimension[] = [
  'path',
  'title',
  'source',
  'referrer',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'site',
  'country',
  'city',
  'device',
  'browser',
];

const isProperty = (field: GroupField): field is `prop:${string}` => field.startsWith('prop:');
const fieldLabel = (field: GroupField) =>
  isProperty(field) ? `property.${field.slice(5)}` : DIMENSION_LABELS[field];

interface Props {
  filter: StatsFilter;
  fields: GroupField[];
  onFieldsChange: (fields: GroupField[]) => void;
}

/**
 * Regroupement multi-champs (ex : page + source + property.merchant) : combien de personnes
 * pour chaque combinaison, premier/dernier horodatage et courbe du groupe (ligne depliee).
 */
export function GroupedStatsCard({ filter, fields, onFieldsChange }: Props) {
  const { interval } = useFilters();
  const siteName = useSiteNames();
  const keys = usePropertyKeys(filter);
  const groups = useGroupedStats(filter, fields, interval);
  const full = fields.length >= MAX_GROUP_FIELDS;
  const add = (value: string) => value && !full && onFieldsChange([...fields, value as GroupField]);

  return (
    <Panel title="Regroupement">
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {fields.map((field) => (
          <span key={field} className="chip border-hud/40 bg-hud/10 !text-[12px] text-hud">
            {fieldLabel(field)}
            <button
              type="button"
              aria-label={`Retirer ${fieldLabel(field)}`}
              className="text-hud/70 hover:text-text"
              onClick={() => onFieldsChange(fields.filter((f) => f !== field))}
            >
              <X size={12} />
            </button>
          </span>
        ))}
        <select
          aria-label="Ajouter un champ de regroupement"
          className="!py-1 text-[12px]"
          value=""
          disabled={full}
          onChange={(e) => add(e.target.value)}
        >
          <option value="">
            {full ? `${MAX_GROUP_FIELDS} champs au plus` : `Regrouper par… (${MAX_GROUP_FIELDS} max)`}
          </option>
          <optgroup label="Dimensions">
            {GROUP_DIMENSIONS.filter((d) => !fields.includes(d)).map((d) => (
              <option key={d} value={d}>
                {DIMENSION_LABELS[d]}
              </option>
            ))}
          </optgroup>
          <optgroup label="Propriétés">
            {(keys.data ?? [])
              .filter((k) => !fields.includes(`prop:${k.key}`))
              .map((k) => (
                <option key={k.key} value={`prop:${k.key}`}>
                  property.{k.key} ({formatInt(k.count)})
                </option>
              ))}
          </optgroup>
        </select>
        {fields.length > 0 && (
          <button type="button" className="label ml-1 hover:text-hud" onClick={() => onFieldsChange([])}>
            tout retirer
          </button>
        )}
      </div>
      {fields.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">
          Choisis des champs (page, source, propriétés…) pour compter les visiteurs par combinaison.
        </p>
      ) : (
        <DataTable<GroupRow>
          rows={groups.data}
          loading={groups.isFetching}
          rowKey={(row) => row.values.join('\u0000')}
          minWidth={fields.length * 140 + 420}
          expand={(row) => <TimeseriesChart points={row.points} interval={interval} height={190} />}
          columns={[
            ...fields.map((field, i) => ({
              key: field,
              title: fieldLabel(field),
              className: 'max-w-[260px]',
              render: (row: GroupRow) => {
                const value = row.values[i] ?? '';
                const label = isProperty(field)
                  ? value
                  : field === 'site'
                    ? siteName(value)
                    : formatDimensionValue(field, value);
                return (
                  <div className="truncate" title={value}>
                    {label}
                  </div>
                );
              },
            })),
            { key: 'visitors', title: 'Visiteurs', align: 'right', render: (row) => formatInt(row.visitors) },
            { key: 'count', title: 'Total', align: 'right', render: (row) => formatInt(row.count) },
            { key: 'first', title: 'Premier', align: 'right', render: (row) => formatDateTime(row.firstTs) },
            { key: 'last', title: 'Dernier', align: 'right', render: (row) => formatDateTime(row.lastTs) },
          ]}
        />
      )}
    </Panel>
  );
}
