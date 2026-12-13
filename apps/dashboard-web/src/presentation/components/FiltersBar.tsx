// Filtres communs (site et periode), en haut a droite des pages de statistiques.
import dayjs from 'dayjs';
import { CalendarRange } from 'lucide-react';
import { useState } from 'react';
import { Segmented, cx } from 'vibe-design';
import { useSites } from '../../application/sites/usecases/siteUseCases';
import { RANGE_PRESETS, type RangePreset } from '../../shared/constants';
import { useFilters } from '../hooks/useFilters';

const ALL_SITES = '__all__';
const DAY = 'YYYY-MM-DD';

export function FiltersBar() {
  const { siteId, preset, range, setSiteId, setPreset, setCustomRange } = useFilters();
  const { data: sites = [] } = useSites();
  const [custom, setCustom] = useState(preset === 'custom');
  const from = dayjs(range.from).format(DAY);
  const to = dayjs(range.to - 1).format(DAY);
  const pick = (start: string, end: string) => {
    if (!start || !end) return;
    const a = dayjs(start).startOf('day');
    const b = dayjs(end).endOf('day');
    if (b.isBefore(a)) return;
    setCustomRange({ from: a.valueOf(), to: b.valueOf() + 1 });
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        aria-label="Site"
        className="!py-1.5 text-[13px]"
        value={siteId ?? ALL_SITES}
        onChange={(e) => setSiteId(e.target.value === ALL_SITES ? undefined : e.target.value)}
      >
        <option value={ALL_SITES}>Tous les sites</option>
        {sites.map((site) => (
          <option key={site.id} value={site.id}>
            {site.name}
            {site.active ? '' : ' (désactivé)'}
          </option>
        ))}
      </select>
      <Segmented<RangePreset | 'custom'>
        label="Période"
        value={custom ? 'custom' : preset}
        onChange={(v) => {
          if (v === 'custom') setCustom(true);
          else {
            setCustom(false);
            setPreset(v);
          }
        }}
        options={[
          ...RANGE_PRESETS.map((p) => ({ value: p.value, label: p.short, title: p.label })),
          { value: 'custom' as const, label: <CalendarRange size={13} />, title: 'Période personnalisée' },
        ]}
      />
      {custom && (
        <div className={cx('flex items-center gap-1.5 text-xs text-muted')}>
          <input
            type="date"
            aria-label="Début"
            className="!px-2 !py-1 text-[12px]"
            value={from}
            max={to}
            onChange={(e) => pick(e.target.value, to)}
          />
          <span>→</span>
          <input
            type="date"
            aria-label="Fin"
            className="!px-2 !py-1 text-[12px]"
            value={to}
            min={from}
            onChange={(e) => pick(from, e.target.value)}
          />
        </div>
      )}
    </div>
  );
}
