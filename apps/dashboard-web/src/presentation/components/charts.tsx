// Graphiques en SVG : courbes dans le temps (une ou plusieurs series, infobulle au survol) et mini-courbes.
import dayjs from 'dayjs';
import { useId, useState } from 'react';
import { Empty, Swatch, cx, useTip, useWidth } from 'vibe-design';
import type { Interval, TimeseriesPoint } from '../../domain/analytics/entities/Stats';
import { formatInt } from '../../shared/format';

export interface Series {
  key: string;
  label: string;
  color: string;
  values: number[];
}

/** Pas « rond » pour l'axe vertical (1, 2, 5 × 10^n), environ 4 graduations. */
function niceStep(max: number) {
  const raw = Math.max(1, max) / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const unit = [1, 2, 5, 10].find((m) => m * pow >= raw) ?? 10;
  return Math.max(1, unit * pow);
}

const compact = (v: number) =>
  v >= 1_000_000
    ? `${+(v / 1_000_000).toFixed(1)} M`
    : v >= 10_000
      ? `${+(v / 1000).toFixed(0)} k`
      : formatInt(v);

const bucketLabel = (ts: number, interval: Interval, long = false) =>
  interval === 'hour'
    ? dayjs(ts).format(long ? 'ddd D MMM, HH:mm' : 'HH:mm')
    : dayjs(ts).format(long ? 'dddd D MMMM' : 'D MMM');

/**
 * Courbes dans le temps (buckets heure ou jour). La premiere serie a un leger remplissage ;
 * le survol montre une ligne de repere et toutes les valeurs du bucket.
 */
export function LineChart({
  buckets,
  series,
  interval,
  height = 240,
  loading,
}: {
  buckets: number[] | undefined;
  series: Series[];
  interval: Interval;
  height?: number;
  loading?: boolean;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const tip = useTip();
  const [hover, setHover] = useState<number | null>(null);
  const gradient = useId();

  const left = 44;
  const right = 8;
  const top = 8;
  const bottom = 22;
  const plotW = Math.max(10, width - left - right);
  const plotH = height - top - bottom;
  const nothing = !buckets?.length || series.every((s) => s.values.every((v) => v === 0));
  const frame = (content: React.ReactNode) => (
    // un seul conteneur, toujours le meme : sa largeur est suivie, l'infobulle s'y positionne
    <div
      ref={(el) => {
        ref.current = el;
        tip.box.current = el;
      }}
      className="relative"
      onPointerLeave={() => {
        tip.hide();
        setHover(null);
      }}
    >
      {content}
      {tip.node}
    </div>
  );
  if (!buckets || nothing) {
    return frame(
      !buckets ? (
        <div className="grid place-items-center text-sm text-muted" style={{ height }}>
          {loading ? 'Chargement…' : 'Aucune donnée'}
        </div>
      ) : (
        <Empty>Aucune donnée sur la période</Empty>
      ),
    );
  }
  const max = Math.max(1, ...series.flatMap((s) => s.values));
  const step = niceStep(max);
  const yMax = Math.ceil(max / step) * step;
  const n = buckets.length;
  const x = (i: number) => left + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const y = (v: number) => top + plotH - (v / yMax) * plotH;
  const ticks = Array.from({ length: Math.round(yMax / step) + 1 }, (_, i) => i * step);
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(plotW / 70))));
  const path = (values: number[]) => values.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join('');
  const first = series[0];

  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const i = Math.round(((e.clientX - box.left - left) / plotW) * (n - 1));
    const index = Math.max(0, Math.min(n - 1, n === 1 ? 0 : i));
    setHover(index);
    tip.show(
      e,
      <>
        <div className="mb-0.5 font-semibold first-letter:uppercase">
          {bucketLabel(buckets[index] ?? 0, interval, true)}
        </div>
        {series.map((s) => (
          <div key={s.key} className="flex items-center gap-1.5">
            <Swatch color={s.color} />
            <span className="text-muted">{s.label}</span>
            <span className="num ml-auto pl-4 font-semibold">{formatInt(s.values[index] ?? 0)}</span>
          </div>
        ))}
      </>,
    );
  };

  return frame(
    <>
      {series.length > 1 && (
        <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1">
          {series.map((s) => (
            <span key={s.key} className="flex min-w-0 items-center gap-1.5 text-xs text-muted">
              <Swatch color={s.color} />
              <span className="truncate">{s.label}</span>
            </span>
          ))}
        </div>
      )}
      {width > 0 && (
        <svg
          width={width}
          height={height}
          className="block touch-pan-y"
          onPointerMove={move}
          role="img"
          aria-label="Courbe dans le temps"
        >
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={first?.color} stopOpacity={0.22} />
              <stop offset="100%" stopColor={first?.color} stopOpacity={0} />
            </linearGradient>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={left} x2={width - right} y1={y(t)} y2={y(t)} stroke="var(--line-soft)" />
              <text
                x={left - 6}
                y={y(t)}
                textAnchor="end"
                dominantBaseline="middle"
                className="num"
                fill="var(--faint)"
                fontSize={10}
              >
                {compact(t)}
              </text>
            </g>
          ))}
          {buckets.map((b, i) =>
            i % every === 0 ? (
              <text
                key={b}
                x={x(i)}
                y={height - 6}
                textAnchor={i === 0 && n > 1 ? 'start' : x(i) > width - right - 30 ? 'end' : 'middle'}
                className="num"
                fill="var(--faint)"
                fontSize={10}
              >
                {bucketLabel(b, interval)}
              </text>
            ) : null,
          )}
          {first && n > 1 && (
            <path
              d={`${path(first.values)}L${x(n - 1)},${y(0)}L${x(0)},${y(0)}Z`}
              fill={`url(#${gradient})`}
            />
          )}
          {series.map((s) => (
            <path
              key={s.key}
              d={path(s.values)}
              fill="none"
              stroke={s.color}
              strokeWidth={1.8}
              strokeLinejoin="round"
              strokeLinecap="round"
              style={{ filter: `drop-shadow(0 0 3px color-mix(in srgb, ${s.color} 45%, transparent))` }}
            />
          ))}
          {n === 1 &&
            series.map((s) => <circle key={s.key} cx={x(0)} cy={y(s.values[0] ?? 0)} r={3} fill={s.color} />)}
          {hover !== null && (
            <g pointerEvents="none">
              <line
                x1={x(hover)}
                x2={x(hover)}
                y1={top}
                y2={top + plotH}
                stroke="var(--hud)"
                strokeOpacity={0.5}
                strokeDasharray="3 3"
              />
              {series.map((s) => (
                <circle
                  key={s.key}
                  cx={x(hover)}
                  cy={y(s.values[hover] ?? 0)}
                  r={3.5}
                  fill="var(--panel)"
                  stroke={s.color}
                  strokeWidth={2}
                />
              ))}
            </g>
          )}
        </svg>
      )}
    </>,
  );
}

/** Mini-courbe d'une tendance (tuiles). */
export function Sparkline({
  values,
  color,
  width = 110,
  height = 34,
  className,
}: {
  values: number[];
  color: string;
  width?: number;
  height?: number;
  className?: string;
}) {
  const gradient = useId();
  if (values.length < 2)
    return <svg viewBox={`0 0 ${width} ${height}`} className={cx('block w-full', className)} />;
  const max = Math.max(1, ...values);
  const x = (i: number) => 1 + (i / (values.length - 1)) * (width - 2);
  const y = (v: number) => height - 2 - (v / max) * (height - 5);
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join('');
  const last = values.length - 1;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={cx('block h-auto w-full overflow-visible', className)}
      aria-hidden
    >
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.3} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={`${d}L${x(last)},${height}L${x(0)},${height}Z`} fill={`url(#${gradient})`} />
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={x(last)} cy={y(values[last] ?? 0)} r={2.5} fill={color} />
    </svg>
  );
}

/** Activite dans le temps : total des evenements et visiteurs uniques par bucket. */
export function TimeseriesChart({
  points,
  interval,
  loading,
  countLabel = 'Total',
  height,
}: {
  points: TimeseriesPoint[] | undefined;
  interval: Interval;
  loading?: boolean;
  countLabel?: string;
  height?: number;
}) {
  return (
    <LineChart
      buckets={points?.map((p) => p.bucket)}
      interval={interval}
      loading={loading}
      height={height}
      series={[
        {
          key: 'count',
          label: countLabel,
          color: 'var(--c-total)',
          values: (points ?? []).map((p) => p.count),
        },
        {
          key: 'visitors',
          label: 'Visiteurs',
          color: 'var(--c-visitors)',
          values: (points ?? []).map((p) => p.visitors),
        },
      ]}
    />
  );
}
