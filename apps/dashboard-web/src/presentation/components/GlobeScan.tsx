// Scan geographique : un globe en points (projection orthographique) ou les villes des visiteurs s'allument,
// les pays a gauche et les sites a droite en etiquettes HUD reliees au globe, les derniers evenements qui
// pingent en direct et defilent en bas. Survol = la zone s'allume, clic = une fenetre HUD avec le detail.
import { Globe2, Radio, type LucideIcon } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { HudPop, HudStat, StatusDot, ago, cx, useDismiss, type HudTone } from 'vibe-design';
import type {
  GeoRow,
  OverviewComparison,
  SiteActivity,
  SitesBreakdown,
  TopRow,
  TrackedEvent,
} from '../../domain/analytics/entities/Stats';
import type { Site } from '../../domain/sites/entities/Site';
import { countryName, flag, formatInt } from '../../shared/format';
import { Delta } from './controls';
import { CENTERS, graticule, landPaths, project, weightedCenter, type LonLat } from './globe';

/** Un site est muet au-dela de 48 h (orange), en alerte au-dela de 7 jours ou s'il n'a jamais rien recu (rouge). */
export function collectTone(site: Site, lastTs: number | null | undefined, now = Date.now()): HudTone {
  if (!site.active) return 'none';
  if (lastTs == null || now - lastTs > 7 * 86_400_000) return 'bad';
  if (now - lastTs > 48 * 3_600_000) return 'warn';
  return 'good';
}

interface Point {
  key: string;
  at: LonLat;
  country: string;
  city: string | null;
  visitors: number;
  sites: Set<string>;
}

type Tag = {
  key: string;
  side: 'left' | 'right';
  label: string;
  icon: ReactNode;
  color: string;
  tone?: HudTone;
  value: string;
  sub?: string;
  /** cible sur le globe (pays) ; absente pour un site (le trait rejoint le bord) */
  at?: LonLat;
  match: (p: Point) => boolean;
  body: ReactNode;
};

const FALLBACK: LonLat = { lon: 2.5, lat: 46 };
const TAG_W = 150;

export function GlobeScan({
  geo,
  countries,
  overview,
  sites,
  activity,
  breakdown,
  live,
  siteId,
  siteName,
  siteColor,
  onSelectSite,
  periodLabel,
  focus,
  pin,
  onPin,
}: {
  geo: GeoRow[] | undefined;
  countries: TopRow[] | undefined;
  overview: OverviewComparison | undefined;
  sites: Site[];
  activity: SiteActivity[] | undefined;
  breakdown: SitesBreakdown | undefined;
  live: TrackedEvent[] | undefined;
  siteId: string | undefined;
  siteName: (id: string) => string;
  siteColor: (id: string) => string;
  onSelectSite: (id: string | undefined) => void;
  periodLabel: string;
  /** zone allumee depuis l'exterieur (survol d'une pastille « En bref ») */
  focus?: string | null;
  /** zone ouverte depuis l'exterieur (clic sur une pastille) */
  pin?: { key: string; n: number } | null;
  onPin?: (key: string | null) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const mobile = size.w > 0 && size.w < 640;
  const W = size.w;
  const H = mobile ? Math.round(Math.min(W * 0.92, 420)) : size.h;
  const FEED = mobile ? 0 : 118;
  const cxp = W / 2;
  const cyp = mobile ? H / 2 + 8 : 44 + (H - FEED - 44) / 2;
  const R = Math.max(
    40,
    mobile ? H / 2 - 34 : Math.min((H - FEED - 44) / 2 - 26, (W - 2 * (TAG_W + 12)) / 2 - 10),
  );

  // points : villes localisees, a defaut le centre du pays
  const points = useMemo(() => {
    const map = new Map<string, Point>();
    for (const row of geo ?? []) {
      const country = row.country?.toUpperCase();
      if (!country || !/^[A-Z]{2}$/.test(country)) continue;
      const exact = row.latitude != null && row.longitude != null;
      const at = exact ? { lat: row.latitude as number, lon: row.longitude as number } : CENTERS[country];
      if (!at) continue;
      const key = exact ? `${country}:${row.city ?? ''}` : `${country}:`;
      const p = map.get(key) ?? {
        key,
        at,
        country,
        city: exact ? row.city : null,
        visitors: 0,
        sites: new Set(),
      };
      p.visitors += row.visitors;
      p.sites.add(row.siteId);
      map.set(key, p);
    }
    return [...map.values()].sort((a, b) => a.visitors - b.visitors);
  }, [geo]);
  const maxVisitors = Math.max(1, ...points.map((p) => p.visitors));
  const home = useMemo(
    () =>
      weightedCenter(
        points.map((p) => ({ at: p.at, weight: p.visitors })),
        FALLBACK,
      ),
    [points],
  );

  const totalVisitors = overview?.current.visitors ?? 0;
  const lastOf = useMemo(() => new Map((activity ?? []).map((a) => [a.siteId, a])), [activity]);
  const statsOf = useMemo(() => new Map((breakdown?.current ?? []).map((s) => [s.siteId, s])), [breakdown]);
  const prevOf = useMemo(() => new Map((breakdown?.previous ?? []).map((s) => [s.siteId, s])), [breakdown]);

  const tags: Tag[] = useMemo(() => {
    const known = (countries ?? []).filter((c) => /^[A-Za-z]{2}$/.test(c.value));
    const sumCountries = (countries ?? []).reduce((n, c) => n + c.visitors, 0);
    const left: Tag[] = known.slice(0, 5).map((c) => {
      const code = c.value.toUpperCase();
      const own = points.filter((p) => p.country === code);
      const at = own.length
        ? weightedCenter(
            own.map((p) => ({ at: p.at, weight: p.visitors })),
            CENTERS[code] ?? FALLBACK,
          )
        : CENTERS[code];
      const cities = (geo ?? [])
        .filter((r) => r.country?.toUpperCase() === code && r.city)
        .reduce(
          (m, r) => m.set(r.city as string, (m.get(r.city as string) ?? 0) + r.visitors),
          new Map<string, number>(),
        );
      const topCities = [...cities].sort((a, b) => b[1] - a[1]).slice(0, 5);
      const bySite = (geo ?? [])
        .filter((r) => r.country?.toUpperCase() === code)
        .reduce((m, r) => m.set(r.siteId, (m.get(r.siteId) ?? 0) + r.visitors), new Map<string, number>());
      const share = sumCountries ? Math.round((c.visitors / sumCountries) * 100) : 0;
      return {
        key: `country:${code}`,
        side: 'left' as const,
        label: countryName(code),
        icon: <span className="text-[12px] leading-none">{flag(code)}</span>,
        color: 'var(--c-visitors)',
        value: formatInt(c.visitors),
        sub: `${share} % des visiteurs${cities.size ? ` · ${cities.size} ville${cities.size > 1 ? 's' : ''}` : ''}`,
        at,
        match: (p: Point) => p.country === code,
        body: (
          <>
            <div className="grid grid-cols-3 gap-2">
              <HudStat label="Visiteurs" value={formatInt(c.visitors)} color="var(--c-visitors)" />
              <HudStat label="Part" value={`${share} %`} />
              <HudStat label="Total" value={formatInt(c.count)} />
            </div>
            {topCities.length > 0 && (
              <ol className="mt-2.5 space-y-0.5 border-t border-line-soft pt-2 text-[12px]">
                {topCities.map(([city, v]) => (
                  <li key={city} className="flex gap-2">
                    <span className="min-w-0 truncate text-text/85">{city}</span>
                    <span className="num ml-auto text-muted">{formatInt(v)}</span>
                  </li>
                ))}
              </ol>
            )}
            {!siteId && bySite.size > 1 && (
              <p className="mt-2 text-[11px] text-faint">
                {[...bySite]
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 4)
                  .map(([id, v]) => `${siteName(id)} ${formatInt(v)}`)
                  .join(' · ')}
              </p>
            )}
            <p className="mt-2 text-[11px] text-faint">
              Visiteurs comptés par ville (une même personne peut compter deux fois).
            </p>
          </>
        ),
      };
    });

    const ranked = [...sites].sort(
      (a, b) =>
        Number(b.id === siteId) - Number(a.id === siteId) ||
        Number(b.active) - Number(a.active) ||
        (statsOf.get(b.id)?.visitors ?? 0) - (statsOf.get(a.id)?.visitors ?? 0),
    );
    const right: Tag[] = ranked.slice(0, 5).map((site) => {
      const a = lastOf.get(site.id);
      const s = statsOf.get(site.id);
      const prev = prevOf.get(site.id);
      const tone = collectTone(site, a?.lastTs);
      const where = (geo ?? [])
        .filter((r) => r.siteId === site.id && r.country)
        .reduce(
          (m, r) => m.set(r.country as string, (m.get(r.country as string) ?? 0) + r.visitors),
          new Map<string, number>(),
        );
      return {
        key: `site:${site.id}`,
        side: 'right' as const,
        label: site.name,
        icon: <span className="h-2 w-2 rounded-full" style={{ background: siteColor(site.id) }} />,
        color: siteColor(site.id),
        tone,
        value: formatInt(s?.visitors ?? 0),
        sub: !site.active ? 'désactivé' : a?.lastTs ? `reçu ${ago(a.lastTs)}` : 'rien reçu',
        match: (p: Point) => p.sites.has(site.id),
        body: (
          <>
            <div className="grid grid-cols-4 gap-2">
              <HudStat label="Visiteurs" value={formatInt(s?.visitors ?? 0)} color={siteColor(site.id)} />
              <HudStat label="Visites" value={formatInt(s?.sessions ?? 0)} />
              <HudStat label="Pages" value={formatInt(s?.screens ?? 0)} />
              <HudStat label="Events" value={formatInt(s?.events ?? 0)} />
            </div>
            <p className="mt-2 text-[12px] text-muted">
              {periodLabel} :{' '}
              <Delta current={s?.visitors ?? 0} previous={prev?.visitors} suffix="de visiteurs" />
            </p>
            <p className="mt-1 text-[12px] text-muted">
              {!site.active ? (
                'Collecte désactivée.'
              ) : a?.lastTs ? (
                <>
                  Dernier événement {ago(a.lastTs)} ({new Date(a.lastTs).toLocaleString('fr-FR')}),{' '}
                  {formatInt(a.recent)} sur 24 h.
                </>
              ) : (
                'Aucun événement reçu : le SDK est-il installé ?'
              )}
            </p>
            {where.size > 0 && (
              <p className="mt-1 text-[11px] text-faint">
                {[...where]
                  .sort((x, y) => y[1] - x[1])
                  .slice(0, 4)
                  .map(([c, v]) => `${flag(c)} ${formatInt(v)}`)
                  .join('  ·  ')}
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              {siteId === site.id ? (
                <button type="button" className="btn !py-1 text-xs" onClick={() => onSelectSite(undefined)}>
                  Revenir à tous les sites
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary !py-1 text-xs"
                  onClick={() => onSelectSite(site.id)}
                >
                  Filtrer sur ce site
                </button>
              )}
              <Link to="/sites" className="label self-center hover:text-hud">
                gérer →
              </Link>
            </div>
          </>
        ),
      };
    });
    return [...left, ...right];
  }, [
    countries,
    points,
    geo,
    sites,
    siteId,
    statsOf,
    prevOf,
    lastOf,
    siteName,
    siteColor,
    onSelectSite,
    periodLabel,
  ]);

  // survol, selection au clic, ouverture depuis l'exterieur (« En bref »)
  const [hover, setHover] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const frame = useDismiss<HTMLDivElement>(pinned !== null, () => setPinned(null));
  useEffect(() => {
    setPinned(pin ? pin.key : null);
  }, [pin]);
  useEffect(() => {
    onPin?.(pinned);
  }, [pinned, onPin]);
  const activeKey = pinned ?? (focus && focus !== 'sites' ? focus : null);
  const active = tags.find((t) => t.key === activeKey) ?? null;
  const lit = active ?? tags.find((t) => t.key === hover) ?? null;
  const allSitesLit = focus === 'sites' && !active;

  // le globe tourne doucement vers le pays allume, sinon vers le centre des visites
  const target = lit?.at ?? home;
  const [view, setView] = useState<LonLat>(home);
  const viewRef = useRef(view);
  useEffect(() => {
    let raf = 0;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step = () => {
      const v = viewRef.current;
      let dLon = target.lon - v.lon;
      if (dLon > 180) dLon -= 360;
      if (dLon < -180) dLon += 360;
      const dLat = target.lat - v.lat;
      const done = reduce || (Math.abs(dLon) < 0.05 && Math.abs(dLat) < 0.05);
      const next = done ? target : { lon: v.lon + dLon * 0.12, lat: v.lat + dLat * 0.12 };
      viewRef.current = next;
      setView(next);
      if (!done) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target.lon, target.lat]); // eslint-disable-line react-hooks/exhaustive-deps

  const land = useMemo(
    () => (W ? landPaths(view, cxp, cyp, R) : { front: '', rim: '' }),
    [view, cxp, cyp, R, W],
  );
  const grid = useMemo(() => (W ? graticule(view, cxp, cyp, R) : ''), [view, cxp, cyp, R, W]);
  const toScreen = (at: LonLat) => {
    const q = project(at, view);
    return { x: cxp + q.x * R, y: cyp + q.y * R, z: q.z };
  };
  const rimPoint = (x: number, y: number): [number, number] => {
    const a = Math.atan2(y - cyp, x - cxp);
    return [cxp + (R + 3) * Math.cos(a), cyp + (R + 3) * Math.sin(a)];
  };

  // les etiquettes : pays a gauche, sites a droite, reparties sur la hauteur au-dessus du flux
  const leftTags = tags.filter((t) => t.side === 'left');
  const rightTags = tags.filter((t) => t.side === 'right');
  const tagTop = (i: number, n: number) => {
    const top = 52;
    const avail = H - FEED - top - 64;
    const gap = Math.min(84, n > 1 ? avail / (n - 1) : 0);
    return top + i * gap + (n > 1 ? (avail - gap * (n - 1)) / 2 : avail / 2);
  };
  const tagEls = useRef<Record<string, HTMLButtonElement | null>>({});
  const [anchors, setAnchors] = useState<Record<string, { x: number; y: number }>>({});
  useLayoutEffect(() => {
    if (mobile || !W) return setAnchors({});
    const out: Record<string, { x: number; y: number }> = {};
    for (const t of tags) {
      const el = tagEls.current[t.key];
      if (el)
        out[t.key] = {
          x: t.side === 'left' ? el.offsetLeft + el.offsetWidth : el.offsetLeft,
          y: el.offsetTop + el.offsetHeight / 2,
        };
    }
    setAnchors(out);
  }, [tags, mobile, W, H]);

  // evenements recents qui pingent sur le globe (10 dernieres minutes)
  const now = Date.now();
  const pings = (live ?? [])
    .filter((e) => now - e.ts < 10 * 60_000)
    .map((e) => {
      const lat = typeof e.context.latitude === 'number' ? e.context.latitude : null;
      const lon = typeof e.context.longitude === 'number' ? e.context.longitude : null;
      const at =
        lat != null && lon != null ? { lat, lon } : e.country ? CENTERS[e.country.toUpperCase()] : undefined;
      return at ? { id: e.id, at, site: e.siteId } : null;
    })
    .filter((p): p is { id: number; at: LonLat; site: string } => p !== null);

  const dimmed = (p: Point) => (lit ? !lit.match(p) : false);
  const pointColor = (p: Point) => (lit?.side === 'right' && lit.match(p) ? lit.color : 'var(--c-visitors)');

  const POP_W = 310;
  const popStyle = (t: Tag): CSSProperties => {
    const el = tagEls.current[t.key];
    if (mobile || !el) return {};
    const below = el.offsetTop > H / 2;
    return {
      ...(t.side === 'left' ? { left: 12 } : { right: 12 }),
      width: POP_W,
      ...(below
        ? { bottom: Math.max(8, H - el.offsetTop - el.offsetHeight) }
        : { top: Math.max(8, el.offsetTop) }),
    };
  };

  const tagButton = (t: Tag, i: number, n: number) => {
    const on = lit?.key === t.key || (allSitesLit && t.side === 'right');
    return (
      <button
        key={t.key}
        ref={(el) => {
          tagEls.current[t.key] = el;
        }}
        type="button"
        aria-expanded={activeKey === t.key}
        onMouseEnter={() => setHover(t.key)}
        onMouseLeave={() => setHover(null)}
        onFocus={() => setHover(t.key)}
        onBlur={() => setHover(null)}
        onClick={() => setPinned((k) => (k === t.key ? null : t.key))}
        className={cx(
          'hud-tag rounded-md px-2.5 py-1.5 transition-opacity duration-300',
          active && active.key !== t.key && 'opacity-25',
          mobile
            ? 'w-full min-w-0 text-left'
            : cx('absolute z-10', t.side === 'left' ? 'left-3 text-left' : 'right-3 text-right'),
        )}
        style={{ ...(mobile ? {} : { top: tagTop(i, n), width: TAG_W }), ['--c' as string]: t.color }}
        data-on={on}
      >
        <div className={cx('flex items-center gap-1.5', !mobile && t.side === 'right' && 'flex-row-reverse')}>
          <span className="grid w-3 shrink-0 place-items-center">{t.icon}</span>
          <span className="label truncate !text-[9px] !tracking-[0.12em]" style={{ color: t.color }}>
            {t.label}
          </span>
          {t.tone && (
            <span className={!mobile && t.side === 'right' ? 'mr-auto' : 'ml-auto'}>
              <StatusDot tone={t.tone} size={6} />
            </span>
          )}
        </div>
        <div className="num truncate text-[17px] font-semibold leading-tight">{t.value}</div>
        {t.sub && <div className="truncate text-[10.5px] text-muted">{t.sub}</div>}
      </button>
    );
  };

  const countriesCount = (countries ?? []).filter((c) => /^[A-Za-z]{2}$/.test(c.value)).length;

  return (
    <div ref={frame} className="relative h-full">
      <div
        ref={box}
        className={cx('relative select-none', mobile ? 'h-auto' : 'h-[640px] lg:h-full lg:min-h-[640px]')}
        style={mobile ? { height: H } : undefined}
      >
        <div className="pointer-events-none absolute inset-0 opacity-60 [background-image:linear-gradient(var(--line-soft)_1px,transparent_1px),linear-gradient(90deg,var(--line-soft)_1px,transparent_1px)] [background-size:32px_32px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-full overflow-hidden">
          <div className="scanline h-24 w-full" />
        </div>
        <div className="label absolute left-4 top-3 z-10 !text-hud/80">Scan géographique</div>
        <div className={cx('absolute right-4 top-2.5 z-10 text-right', mobile && 'hidden')}>
          <div className="label !text-[9px]">{periodLabel}</div>
          <div className="num text-[15px] font-semibold leading-tight">
            {formatInt(totalVisitors)} <span className="text-[11px] font-normal text-muted">visiteurs</span>
          </div>
          <div className="text-[10.5px] text-muted">
            {countriesCount} pays
            {overview && (
              <>
                {' '}
                · <Delta current={overview.current.visitors} previous={overview.previous.visitors} />
              </>
            )}
          </div>
        </div>

        {W > 0 && (
          <svg
            className="absolute inset-0 h-full w-full overflow-visible"
            role="img"
            aria-label={`Globe des visites : ${formatInt(totalVisitors)} visiteurs, ${countriesCount} pays`}
          >
            <defs>
              <radialGradient id="globe-glow">
                <stop offset="60%" stopColor="var(--hud)" stopOpacity={0.06} />
                <stop offset="100%" stopColor="var(--hud)" stopOpacity={0} />
              </radialGradient>
              <radialGradient id="globe-shade" cx="40%" cy="35%">
                <stop offset="0%" stopColor="var(--hud)" stopOpacity={0.1} />
                <stop offset="100%" stopColor="var(--hud)" stopOpacity={0.01} />
              </radialGradient>
              <linearGradient id="globe-band" x1="0" x2="1">
                <stop offset="0%" stopColor="var(--hud)" stopOpacity={0} />
                <stop offset="85%" stopColor="var(--hud)" stopOpacity={0.12} />
                <stop offset="100%" stopColor="var(--hud)" stopOpacity={0.35} />
              </linearGradient>
              <clipPath id="globe-clip">
                <circle cx={cxp} cy={cyp} r={R} />
              </clipPath>
            </defs>

            {/* halo, disque, graticule, terres */}
            <circle cx={cxp} cy={cyp} r={R * 1.35} fill="url(#globe-glow)" />
            <circle cx={cxp} cy={cyp} r={R} fill="url(#globe-shade)" />
            <path d={grid} fill="none" stroke="var(--hud)" strokeWidth={0.6} opacity={0.18} />
            <path
              d={land.rim}
              fill="none"
              stroke="var(--hud)"
              strokeWidth={Math.max(1.6, R / 95)}
              strokeLinecap="round"
              opacity={0.22}
            />
            <path
              d={land.front}
              fill="none"
              stroke="var(--hud)"
              strokeWidth={Math.max(1.8, R / 85)}
              strokeLinecap="round"
              opacity={0.45}
            />
            <g clipPath="url(#globe-clip)" className="pointer-events-none">
              <rect
                x={cxp - R - R * 0.6}
                y={cyp - R}
                width={R * 0.6}
                height={R * 2}
                fill="url(#globe-band)"
                className="globe-sweep"
                style={{ ['--sweep' as string]: `${R * 2.6}px` }}
              />
            </g>
            <circle
              cx={cxp}
              cy={cyp}
              r={R}
              fill="none"
              stroke="var(--hud)"
              strokeWidth={1.2}
              opacity={0.6}
              style={{ filter: 'drop-shadow(0 0 6px var(--hud))' }}
            />

            {/* couronne graduee */}
            <g opacity={0.6}>
              <circle
                cx={cxp}
                cy={cyp}
                r={R + 10}
                fill="none"
                stroke="var(--hud)"
                strokeWidth={0.6}
                strokeDasharray="1 5"
              />
              {Array.from({ length: 36 }, (_, i) => {
                const a = (i / 36) * 2 * Math.PI;
                const major = i % 9 === 0;
                const r1 = R + 14;
                const r2 = R + (major ? 22 : 18);
                return (
                  <line
                    key={i}
                    x1={cxp + r1 * Math.cos(a)}
                    y1={cyp + r1 * Math.sin(a)}
                    x2={cxp + r2 * Math.cos(a)}
                    y2={cyp + r2 * Math.sin(a)}
                    stroke="var(--hud)"
                    strokeWidth={major ? 1.4 : 0.8}
                    opacity={major ? 0.9 : 0.5}
                  />
                );
              })}
            </g>

            {/* traits vers les etiquettes */}
            {!mobile &&
              tags.map((t) => {
                const a = anchors[t.key];
                if (!a) return null;
                const on = lit?.key === t.key || (allSitesLit && t.side === 'right');
                const ex = a.x + (t.side === 'left' ? 16 : -16);
                let end: [number, number];
                if (t.at) {
                  const s = toScreen(t.at);
                  end = s.z > 0.02 ? [s.x, s.y] : rimPoint(s.x, s.y);
                } else end = rimPoint(ex, a.y);
                return (
                  <g
                    key={t.key}
                    className="pointer-events-none"
                    style={{ color: t.color }}
                    opacity={on ? 1 : lit ? 0.15 : 0.45}
                  >
                    <polyline
                      points={`${a.x},${a.y} ${ex},${a.y} ${end[0]},${end[1]}`}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={on ? 1.4 : 1}
                      strokeDasharray={on ? '4 4' : undefined}
                      className={on ? 'dash' : undefined}
                    />
                    <circle cx={end[0]} cy={end[1]} r={on ? 3.5 : 2.5} fill="currentColor" />
                  </g>
                );
              })}

            {/* villes des visiteurs */}
            {points.map((p) => {
              const s = toScreen(p.at);
              if (s.z <= 0) return null;
              const r = 2.2 + 7 * Math.sqrt(p.visitors / maxVisitors);
              const c = pointColor(p);
              const off = dimmed(p);
              return (
                <g
                  key={p.key}
                  opacity={(off ? 0.15 : 1) * (0.35 + 0.65 * Math.min(1, s.z * 1.6))}
                  style={{ transition: 'opacity .3s' }}
                >
                  <circle
                    cx={s.x}
                    cy={s.y}
                    r={r}
                    fill={c}
                    fillOpacity={0.28}
                    stroke={c}
                    strokeWidth={1}
                    style={!off && lit ? { filter: `drop-shadow(0 0 5px ${c})` } : undefined}
                  />
                  <circle cx={s.x} cy={s.y} r={1.6} fill={c} />
                  <title>{`${p.city ?? countryName(p.country)} : ${formatInt(p.visitors)} visiteur${p.visitors > 1 ? 's' : ''}`}</title>
                </g>
              );
            })}

            {/* en direct : evenements des 10 dernieres minutes */}
            {pings.map((p) => {
              const s = toScreen(p.at);
              if (s.z <= 0) return null;
              return (
                <g key={p.id} className="pointer-events-none" style={{ color: siteColor(p.site) }}>
                  <circle cx={s.x} cy={s.y} r={6} fill="currentColor" className="ping" opacity={0.55} />
                  <circle cx={s.x} cy={s.y} r={2.4} fill="currentColor" />
                </g>
              );
            })}
          </svg>
        )}

        {!mobile && (
          <>
            {leftTags.map((t, i) => tagButton(t, i, leftTags.length))}
            {rightTags.map((t, i) => tagButton(t, i, rightTags.length))}
          </>
        )}
        {!mobile && !leftTags.length && geo && (
          <div className="absolute left-4 top-1/2 w-[150px] -translate-y-1/2 text-[11px] text-muted">
            Aucun pays connu sur la période (géolocalisation désactivée ou pas encore de visite).
          </div>
        )}

        {!mobile && <LiveFeed live={live} siteId={siteId} siteName={siteName} siteColor={siteColor} />}

        {active && !mobile && (
          <HudPop
            key={active.key}
            title={active.label}
            color={active.color}
            tone={active.tone}
            icon={active.side === 'left' ? Globe2 : undefined}
            onClose={pinned ? () => setPinned(null) : undefined}
            className="absolute"
            style={popStyle(active)}
          >
            {active.body}
          </HudPop>
        )}
      </div>

      {mobile && (
        <div className="space-y-2 p-3 pt-0">
          <div className="grid grid-cols-2 gap-2">{tags.map((t, i) => tagButton(t, i, tags.length))}</div>
          {active && (
            <HudPop
              key={active.key}
              title={active.label}
              color={active.color}
              tone={active.tone}
              onClose={() => setPinned(null)}
              className="relative w-full"
            >
              {active.body}
            </HudPop>
          )}
          <LiveFeed live={live} siteId={siteId} siteName={siteName} siteColor={siteColor} inline />
        </div>
      )}
    </div>
  );
}

/** Flux en direct : les derniers evenements recus (24 h), relus toutes les 15 s. */
function LiveFeed({
  live,
  siteId,
  siteName,
  siteColor,
  inline,
}: {
  live: TrackedEvent[] | undefined;
  siteId: string | undefined;
  siteName: (id: string) => string;
  siteColor: (id: string) => string;
  inline?: boolean;
}) {
  const rows = (live ?? []).slice(0, inline ? 5 : 4);
  const Icon: LucideIcon = Radio;
  return (
    <div
      className={cx(
        'z-10 rounded-md border border-line bg-overlay/80 px-3 py-2 backdrop-blur',
        !inline && 'absolute inset-x-3 bottom-3',
      )}
    >
      <div className="mb-1 flex items-center gap-1.5">
        <Icon size={12} className="text-hud" />
        <span className="label !text-[9px] !text-hud/90">Flux en direct</span>
        <span className="pulse ml-1 h-1.5 w-1.5 rounded-full bg-good" />
        <Link to="/events" className="label ml-auto !text-[9px] hover:text-hud">
          explorer →
        </Link>
      </div>
      {!live ? (
        <div className="py-1 text-[12px] text-muted">Chargement…</div>
      ) : !rows.length ? (
        <div className="py-1 text-[12px] text-muted">Rien reçu depuis 24 h.</div>
      ) : (
        <ul className="space-y-0.5">
          {rows.map((e) => (
            <li
              key={e.id}
              className="grid grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-2 text-[12px] sm:grid-cols-[60px_minmax(0,0.8fr)_minmax(0,1.2fr)_auto]"
            >
              <span className="num text-faint">
                {new Date(e.ts).toLocaleTimeString('fr-FR', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: inline ? undefined : '2-digit',
                })}
              </span>
              {!siteId && (
                <span className="hidden min-w-0 items-center gap-1.5 truncate text-muted sm:flex">
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ background: siteColor(e.siteId) }}
                  />
                  <span className="truncate">{siteName(e.siteId)}</span>
                </span>
              )}
              <span className={cx('min-w-0 truncate', siteId && 'sm:col-span-2')}>
                <span className={e.type === 'screen' ? 'text-screens' : 'text-events'}>
                  {e.type === 'screen' ? '▸' : '◆'}
                </span>{' '}
                {e.type === 'screen' ? (e.path ?? e.name) : e.name}
              </span>
              <span className="truncate text-right text-muted">
                {e.country ? `${flag(e.country)} ${e.city ?? ''}` : '—'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
