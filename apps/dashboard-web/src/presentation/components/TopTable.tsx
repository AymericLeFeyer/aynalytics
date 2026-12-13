import type { ReactNode } from 'react';
import { Panel } from 'vibe-design';
import type { TopRow } from '../../domain/analytics/entities/Stats';
import { formatInt } from '../../shared/format';
import { DataTable, ShareBar } from './controls';

interface Props {
  title: ReactNode;
  rows: TopRow[] | undefined;
  loading?: boolean;
  valueLabel?: string;
  /** Rend les lignes cliquables (drill-down). */
  onSelect?: (value: string) => void;
  extra?: ReactNode;
  /** Libelle affiche (la valeur brute reste utilisee pour le drill-down). */
  formatValue?: (value: string) => string;
  color?: string;
  /** Sans panneau (deja dans un panneau). */
  bare?: boolean;
  className?: string;
}

/** Classement : valeur, barre de part, total et visiteurs. */
export function TopTable({
  title,
  rows,
  loading,
  valueLabel = 'Valeur',
  onSelect,
  extra,
  formatValue = (value) => value,
  color = 'var(--c-visitors)',
  bare,
  className,
}: Props) {
  const max = Math.max(1, ...(rows ?? []).map((r) => r.count));
  const table = (
    <DataTable<TopRow>
      rows={rows}
      loading={loading}
      rowKey={(r) => r.value}
      onRowClick={onSelect ? (r) => onSelect(r.value) : undefined}
      columns={[
        {
          key: 'value',
          title: valueLabel,
          className: 'max-w-0 w-full',
          render: (r) => (
            <>
              <div className="truncate" title={r.value}>
                {formatValue(r.value)}
              </div>
              <ShareBar value={r.count / max} color={color} />
            </>
          ),
        },
        { key: 'count', title: 'Total', align: 'right', render: (r) => formatInt(r.count) },
        { key: 'visitors', title: 'Visiteurs', align: 'right', render: (r) => formatInt(r.visitors) },
      ]}
    />
  );
  if (bare) return table;
  return (
    <Panel title={title} right={extra} className={className}>
      {table}
    </Panel>
  );
}
