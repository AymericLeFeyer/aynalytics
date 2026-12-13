// Centre de controle : le scan geographique des visites, « En bref », les indices et les tendances de la periode.
import {
  Activity,
  ExternalLink,
  Globe2,
  MousePointerClick,
  Radar,
  Share2,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import {
  BriefTag,
  HudPop,
  HudStat,
  Indices,
  Notice,
  PageHeader,
  Panel,
  ago,
  cx,
  useDismiss,
  useMedia,
  type HudTone,
  type IndexItem,
} from 'vibe-design';
import {
  useEngagement,
  useGeo,
  useLiveEvents,
  useOverview,
  usePropertyBreakdown,
  useSiteActivity,
  useSitesBreakdown,
  useTimeseries,
  useTopValues,
} from '../../application/analytics/usecases/analyticsUseCases';
import { useSites } from '../../application/sites/usecases/siteUseCases';
import type { StatsFilter, TimeseriesPoint } from '../../domain/analytics/entities/Stats';
import { RANGE_PRESETS } from '../../shared/constants';
import { countryName, flag, formatInt, formatNumber, variation } from '../../shared/format';
import { Sparkline } from '../components/charts';
import { Delta } from '../components/controls';
import { FiltersBar } from '../components/FiltersBar';
import { GlobeScan, collectTone } from '../components/GlobeScan';
import { useFilters } from '../hooks/useFilters';
import { useSiteColors, useSiteNames } from '../hooks/useSiteNames';

const clamp = (v: number) => Math.max(0, Math.min(100, v));
const pct = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : null);
const plural = (n: number, word: string) => `${formatInt(n)} ${word}${n > 1 ? 's' : ''}`;
const signed = (v: number | null) => {
  if (v === null) return 'nouveau';
  const r = Math.round(v);
  return r === 0 ? 'stable' : `${r > 0 ? '+' : '−'}${Math.abs(r)} %`;
};

interface BriefItem {
  key: string;
  /** zone du scan ouverte au clic (ordinateur) ; sans zone, la pastille s'ouvre sur place */
  zone: string | null;
  label: string;
  icon: LucideIcon;
  color: string;
  tone: HudTone;
  word?: string;
  text: string;
  detail: ReactNode;
}

export function ControlPage() {
  const { filter, interval, preset, range, siteId, setSiteId } = useFilters();
  const siteName = useSiteNames();
  const siteColor = useSiteColors();
  const outboundFilter = useMemo<StatsFilter>(
    () => ({ ...filter, type: 'event', name: 'outbound_click' }),
    [filter],
  );

  const overview = useOverview(filter);
  const engagement = useEngagement(filter);
  const geo = useGeo(filter);
  const countries = useTopValues(filter, 'country', 10);
  const { data: sites = [], isSuccess: sitesLoaded } = useSites();
  const { data: activity } = useSiteActivity();
  const breakdown = useSitesBreakdown(filter);
  const live = useLiveEvents(siteId);
  const series = useTimeseries(filter, interval);
  const screens = useTimeseries(
    useMemo(() => ({ ...filter, type: 'screen' as const }), [filter]),
    interval,
  );
  const events = useTimeseries(
    useMemo(() => ({ ...filter, type: 'event' as const }), [filter]),
    interval,
  );
  const outbound = useTimeseries(outboundFilter, interval);
  const hosts = usePropertyBreakdown(outboundFilter, 'host', 5);
  const sources = useTopValues(filter, 'source', 6);

  const periodLabel =
    preset === 'custom'
      ? `${new Date(range.from).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} → ${new Date(range.to - 1).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}`
      : (RANGE_PRESETS.find((p) => p.value === preset)?.label ?? '');

  const o = overview.data;
  const e = engagement.data;
  const cur = o?.current;
  const prev = o?.previous;
  const trend = cur && prev ? variation(cur.visitors, prev.visitors) : null;
  const trendIndex =
    !cur || !prev
      ? null
      : prev.visitors > 0
        ? clamp(50 + 50 * ((cur.visitors - prev.visitors) / prev.visitors))
        : cur.visitors > 0
          ? 100
          : null;
  const bounceFree = e ? pct(e.current.multiPage, e.current.sessions) : null;
  const bounceFreePrev = e ? pct(e.previous.multiPage, e.previous.sessions) : null;
  const conversion = e ? pct(e.current.converted, e.current.sessions) : null;
  const conversionPrev = e ? pct(e.previous.converted, e.previous.sessions) : null;
  const pagesPerVisit = cur && cur.sessions ? cur.screens / cur.sessions : null;

  // « En bref » → zone ouverte sur le scan
  const [focus, setFocus] = useState<string | null>(null);
  const [pin, setPin] = useState<{ key: string; n: number } | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const scanRef = useRef<HTMLDivElement>(null);
  const pick = (zone: string | null) => {
    setPin(zone ? { key: zone, n: Date.now() } : null);
    const r = scanRef.current?.getBoundingClientRect();
    if (zone && r && (r.bottom < 120 || r.top > window.innerHeight - 120))
      scanRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const items = useMemo((): BriefItem[] => {
    const list: BriefItem[] = [];
    // trafic
    {
      const tone: HudTone =
        !cur || (!cur.visitors && !prev?.visitors)
          ? 'none'
          : trend === null || trend >= 10
            ? 'good'
            : trend >= -10
              ? 'ok'
              : trend >= -35
                ? 'warn'
                : 'bad';
      list.push({
        key: 'trafic',
        zone: null,
        label: 'Trafic',
        icon: TrendingUp,
        color: 'var(--c-visitors)',
        tone,
        word:
          tone === 'none'
            ? undefined
            : tone === 'good'
              ? 'En hausse'
              : tone === 'ok'
                ? 'Stable'
                : tone === 'warn'
                  ? 'En baisse'
                  : 'Chute',
        text:
          cur && prev
            ? `${plural(cur.visitors, 'visiteur')} sur ${periodLabel.toLowerCase()}, ${signed(trend)} par rapport à la période précédente (${formatInt(prev.visitors)}).`
            : 'Chargement…',
        detail: cur && prev && (
          <>
            <div className="grid grid-cols-4 gap-2">
              <HudStat label="Visiteurs" value={formatInt(cur.visitors)} color="var(--c-visitors)" />
              <HudStat label="Visites" value={formatInt(cur.sessions)} color="var(--c-sessions)" />
              <HudStat label="Pages" value={formatInt(cur.screens)} color="var(--c-screens)" />
              <HudStat label="Events" value={formatInt(cur.events)} color="var(--c-events)" />
            </div>
            <p className="mt-2 text-[12px] text-muted">
              Période précédente : {formatInt(prev.visitors)} visiteurs, {formatInt(prev.sessions)} visites,{' '}
              {formatInt(prev.screens)} pages vues, {formatInt(prev.events)} événements.
            </p>
          </>
        ),
      });
    }
    // collecte
    {
      const active = sites.filter((s) => s.active);
      const last = new Map((activity ?? []).map((a) => [a.siteId, a.lastTs]));
      const states = active.map((s) => ({
        site: s,
        tone: collectTone(s, last.get(s.id)),
        at: last.get(s.id) ?? null,
      }));
      const late = states.filter((x) => x.tone !== 'good').sort((a, b) => (a.at ?? 0) - (b.at ?? 0));
      const tone: HudTone =
        !sitesLoaded || !active.length
          ? 'none'
          : late.some((x) => x.tone === 'bad')
            ? 'bad'
            : late.length
              ? 'warn'
              : 'good';
      const worst = late[0];
      list.push({
        key: 'collecte',
        zone: worst ? `site:${worst.site.id}` : 'sites',
        label: 'Collecte',
        icon: Radar,
        color: 'var(--hud)',
        tone,
        word:
          tone === 'none'
            ? active.length
              ? undefined
              : 'Aucun site'
            : late.length
              ? `${late.length} muet${late.length > 1 ? 's' : ''}`
              : 'À jour',
        text: !active.length
          ? 'Aucun site actif : crée un site pour obtenir une clé de tracking.'
          : !late.length
            ? `${plural(active.length, 'site actif')}${active.length > 1 ? ', tous ont' : ', il a'} envoyé des données dans les 48 h.`
            : late
                .map(
                  (x) =>
                    `${x.site.name} ${x.at ? `muet depuis ${ago(x.at).replace('il y a ', '')}` : 'n’a jamais rien envoyé'}`,
                )
                .join(' ; ') + '.',
        detail: null,
      });
    }
    // origine
    {
      const known = (countries.data ?? []).filter((c) => /^[A-Za-z]{2}$/.test(c.value));
      const total = (countries.data ?? []).reduce((n, c) => n + c.visitors, 0);
      const [first, second] = known;
      list.push({
        key: 'origine',
        zone: first ? `country:${first.value.toUpperCase()}` : null,
        label: 'Origine',
        icon: Globe2,
        color: 'var(--c-visitors)',
        tone: first ? 'ok' : 'none',
        word: first ? `${known.length} pays` : undefined,
        text: first
          ? `${flag(first.value)} ${countryName(first.value)} : ${Math.round((first.visitors / total) * 100)} % des visiteurs${second ? `, puis ${countryName(second.value)} (${Math.round((second.visitors / total) * 100)} %)` : ''}.`
          : 'Pas encore de visite localisée sur la période.',
        detail: (
          <p className="text-[12px] text-muted">
            La géolocalisation (DB-IP) n’a encore localisé aucune visite sur la période.
          </p>
        ),
      });
    }
    // engagement
    {
      const tone: HudTone =
        bounceFree === null ? 'none' : bounceFree >= 40 ? 'good' : bounceFree >= 25 ? 'ok' : 'warn';
      list.push({
        key: 'engagement',
        zone: null,
        label: 'Engagement',
        icon: Activity,
        color: 'var(--c-screens)',
        tone,
        text:
          bounceFree === null
            ? 'Aucune visite sur la période.'
            : `${Math.round(bounceFree)} % des visites voient au moins 2 pages${pagesPerVisit ? `, ${formatNumber(pagesPerVisit)} pages par visite` : ''}.`,
        detail: e && (
          <>
            <div className="grid grid-cols-3 gap-2">
              <HudStat label="Visites" value={formatInt(e.current.sessions)} color="var(--c-sessions)" />
              <HudStat label="2 pages et +" value={formatInt(e.current.multiPage)} color="var(--c-screens)" />
              <HudStat label="Pages / visite" value={pagesPerVisit ? formatNumber(pagesPerVisit) : '—'} />
            </div>
            <p className="mt-2 text-[12px] text-muted">
              Rebond (une seule page) : {formatInt(e.current.sessions - e.current.multiPage)} visites. Période
              précédente :{' '}
              {bounceFreePrev === null
                ? 'aucune visite'
                : `${Math.round(bounceFreePrev)} % de visites à 2 pages et plus`}
              .
            </p>
          </>
        ),
      });
    }
    // clics sortants
    {
      const c = e?.current.outboundClicks ?? 0;
      const p = e?.previous.outboundClicks ?? 0;
      const v = variation(c, p);
      const top = hosts.data?.rows[0];
      const tone: HudTone =
        !e || (!c && !p) ? 'none' : v !== null && v <= -30 ? 'warn' : v === null || v >= 10 ? 'good' : 'ok';
      list.push({
        key: 'sortants',
        zone: null,
        label: 'Clics sortants',
        icon: MousePointerClick,
        color: 'var(--c-outbound)',
        tone,
        word: tone === 'none' ? 'Aucun' : signed(v),
        text: !e
          ? 'Chargement…'
          : !c
            ? 'Aucun clic vers un autre site sur la période.'
            : `${plural(c, 'clic')} (${Math.round(pct(e.current.withOutbound, e.current.sessions) ?? 0)} % des visites)${top ? `, surtout vers ${top.value}` : ''}.`,
        detail: e && (
          <>
            <div className="grid grid-cols-3 gap-2">
              <HudStat label="Clics" value={formatInt(c)} color="var(--c-outbound)" />
              <HudStat label="Visites" value={formatInt(e.current.withOutbound)} />
              <HudStat label="Préc." value={formatInt(p)} />
            </div>
            {!!hosts.data?.rows.length && (
              <ol className="mt-2.5 space-y-0.5 border-t border-line-soft pt-2 text-[12px]">
                {hosts.data.rows.map((r) => (
                  <li key={r.value} className="flex gap-2">
                    <span className="min-w-0 truncate text-text/85">{r.value}</span>
                    <span className="num ml-auto text-muted">{formatInt(r.count)}</span>
                  </li>
                ))}
              </ol>
            )}
            <Link
              to="/events?type=event&name=outbound_click&key=host"
              className="label mt-3 inline-flex items-center gap-1 hover:text-hud"
              style={{ color: 'var(--c-outbound)' }}
            >
              explorer les clics <ExternalLink size={11} />
            </Link>
          </>
        ),
      });
    }
    // acquisition
    {
      const rows = sources.data ?? [];
      const total = rows.reduce((n, r) => n + r.visitors, 0);
      const direct = rows.find((r) => r.value === 'direct')?.visitors ?? 0;
      const outside = rows.filter((r) => r.value !== 'direct' && r.value !== 'server');
      const share = total ? Math.round(((total - direct) / total) * 100) : null;
      const top = outside[0];
      list.push({
        key: 'acquisition',
        zone: null,
        label: 'Acquisition',
        icon: Share2,
        color: 'var(--c-sessions)',
        tone: share === null ? 'none' : share >= 30 ? 'good' : share >= 10 ? 'ok' : 'warn',
        word: share === null ? undefined : `${share} % référés`,
        text:
          share === null
            ? 'Pas encore de visite sur la période.'
            : top
              ? `${share} % des visiteurs arrivent d’ailleurs, d’abord via ${top.value} (${Math.round((top.visitors / total) * 100)} %).`
              : 'Toutes les visites sont directes (sans référent ni campagne).',
        detail: (
          <>
            <ol className="space-y-0.5 text-[12px]">
              {rows.map((r) => (
                <li key={r.value} className="flex gap-2">
                  <span className="min-w-0 truncate text-text/85">{r.value}</span>
                  <span className="num ml-auto text-muted">{formatInt(r.visitors)} visiteurs</span>
                </li>
              ))}
            </ol>
            <p className="mt-2 text-[11px] text-faint">
              Source = utm_source, sinon le domaine référent, sinon « direct ». Parts calculées sur les 6
              premières sources.
            </p>
          </>
        ),
      });
    }
    return list;
  }, [
    cur,
    prev,
    trend,
    periodLabel,
    sites,
    sitesLoaded,
    activity,
    countries.data,
    bounceFree,
    bounceFreePrev,
    pagesPerVisit,
    e,
    hosts.data,
    sources.data,
  ]);

  const indices: IndexItem[] = [
    {
      key: 'tendance',
      label: 'Tendance',
      value: trendIndex,
      color: 'var(--c-visitors)',
      title: 'Indice de tendance',
      explain: (
        <>
          <p>
            Les visiteurs uniques de la période comparés à la période précédente de même durée : <b>50</b> =
            autant, <b>100</b> = le double ou plus, <b>0</b> = plus aucun visiteur.
          </p>
          <p>
            Calcul : 50 + 50 × (maintenant − avant) ÷ avant. Maintenant <b>{formatInt(cur?.visitors ?? 0)}</b>
            , avant <b>{formatInt(prev?.visitors ?? 0)}</b> ({signed(trend)}).
          </p>
        </>
      ),
    },
    {
      key: 'engagement',
      label: 'Lecture',
      value: bounceFree,
      color: 'var(--c-screens)',
      title: 'Indice de lecture',
      explain: (
        <>
          <p>
            La part des visites qui ne rebondissent pas : au moins <b>2 pages vues</b> dans la même visite
            (session du SDK, 30 min d’inactivité). Les envois serveur ne comptent pas.
          </p>
          <p>
            <b>{formatInt(e?.current.multiPage ?? 0)}</b> visites sur{' '}
            <b>{formatInt(e?.current.sessions ?? 0)}</b>
            {bounceFreePrev !== null && (
              <>
                {' '}
                ; période précédente <b>{Math.round(bounceFreePrev)} %</b>
              </>
            )}
            .
          </p>
        </>
      ),
    },
    {
      key: 'conversion',
      label: 'Action',
      value: conversion,
      color: 'var(--c-events)',
      title: 'Indice d’action',
      explain: (
        <>
          <p>
            La part des visites qui déclenchent au moins un <b>événement</b> : clic sortant (lien d’achat,
            partenaire…) ou événement envoyé par ton code (<code>track</code>, <code>data-ay-event</code>).
          </p>
          <p>
            <b>{formatInt(e?.current.converted ?? 0)}</b> visites sur{' '}
            <b>{formatInt(e?.current.sessions ?? 0)}</b>
            {conversionPrev !== null && (
              <>
                {' '}
                ; période précédente <b>{Math.round(conversionPrev)} %</b>
              </>
            )}
            .
          </p>
        </>
      ),
    },
  ];

  const gauge = useMedia('(min-width: 640px)') ? 104 : 92;
  const values = (points: TimeseriesPoint[] | undefined, key: 'count' | 'visitors') =>
    (points ?? []).map((p) => p[key]);

  return (
    <div className="space-y-5 lg:space-y-4">
      <PageHeader
        kicker="Centre de contrôle"
        title={siteId ? siteName(siteId) : 'Tous les sites'}
        right={<FiltersBar />}
      />
      {sitesLoaded && !sites.length && (
        <Notice
          action={
            <Link to="/sites" className="btn btn-primary">
              Créer un site
            </Link>
          }
        >
          Aucun site pour l’instant : crée un site, puis ajoute le SDK sur ses pages pour voir arriver les
          visites.
        </Notice>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.45fr_1fr] lg:gap-4 [&>*]:min-w-0">
        <div ref={scanRef} className="scroll-mt-20">
          <Panel className="h-full overflow-hidden !p-0">
            <GlobeScan
              geo={geo.data}
              countries={countries.data}
              overview={o}
              sites={sites}
              activity={activity}
              breakdown={breakdown.data}
              live={live.data?.items}
              siteId={siteId}
              siteName={siteName}
              siteColor={siteColor}
              onSelectSite={setSiteId}
              periodLabel={periodLabel}
              focus={focus}
              pin={pin}
              onPin={setPinned}
            />
          </Panel>
        </div>

        <div className="flex flex-col gap-5 lg:gap-4">
          <Panel title="En bref" accent="var(--hud)" className="flex-1">
            <Brief items={items} active={pinned} onFocus={setFocus} onPick={pick} />
          </Panel>
          <Panel title="Indices" accent="var(--hud)">
            <Indices size={gauge} items={indices} />
          </Panel>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Trend
          label="Visiteurs"
          color="var(--c-visitors)"
          values={values(series.data, 'visitors')}
          value={cur?.visitors}
          previous={prev?.visitors}
        />
        <Trend
          label="Pages vues"
          color="var(--c-screens)"
          values={values(screens.data, 'count')}
          value={cur?.screens}
          previous={prev?.screens}
        />
        <Trend
          label="Événements"
          color="var(--c-events)"
          values={values(events.data, 'count')}
          value={cur?.events}
          previous={prev?.events}
        />
        <Trend
          label="Clics sortants"
          color="var(--c-outbound)"
          values={values(outbound.data, 'count')}
          value={e?.current.outboundClicks}
          previous={e?.previous.outboundClicks}
        />
      </div>
    </div>
  );
}

/** Tuile de tendance : valeur de la periode, variation, mini-courbe. */
function Trend({
  label,
  values,
  color,
  value,
  previous,
}: {
  label: string;
  values: number[];
  color: string;
  value?: number;
  previous?: number;
}) {
  return (
    <div className="panel p-3.5">
      <div className="label flex items-center gap-1.5 !text-[9.5px]">
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ background: color, boxShadow: `0 0 6px ${color}` }}
        />
        <span className="truncate">{label}</span>
      </div>
      <div className="mt-1 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <div className="num text-xl font-semibold">{value === undefined ? '—' : formatInt(value)}</div>
          {value !== undefined ? (
            <Delta current={value} previous={previous} />
          ) : (
            <span className="text-xs">&nbsp;</span>
          )}
        </div>
        <div className="w-[45%] max-w-[110px] shrink-0">
          <Sparkline values={values} color={color} width={110} height={36} />
        </div>
      </div>
    </div>
  );
}

/** « En bref » : une pastille par sujet ; survol = la zone s'allume sur le scan, clic = la zone s'ouvre (ou la pastille, sans zone). */
function Brief({
  items,
  active,
  onFocus,
  onPick,
}: {
  items: BriefItem[];
  active: string | null;
  onFocus: (k: string | null) => void;
  onPick: (k: string | null) => void;
}) {
  const desktop = useMedia('(min-width: 1024px)');
  const [open, setOpen] = useState<string | null>(null);
  const box = useDismiss<HTMLDivElement>(open !== null, () => setOpen(null));
  // la premiere pastille prend toute la largeur, la derniere aussi si elle resterait seule sur sa ligne
  const wide = (n: number) => n === 0 || (n === items.length - 1 && n % 2 === 1);
  return (
    <div ref={box} className="grid gap-2.5 sm:grid-cols-2">
      {items.map((it, n) => {
        const onScan = desktop && it.zone !== null;
        if (open === it.key) {
          return (
            <HudPop
              key={it.key}
              title={it.label}
              color={it.color}
              tone={it.tone}
              word={it.word}
              icon={it.icon}
              onClose={() => setOpen(null)}
              className={cx('w-full max-w-none', wide(n) && 'sm:col-span-2')}
            >
              <p className="mb-2 text-sm">{it.text}</p>
              {it.detail}
              {!desktop && it.zone && (
                <p className="mt-2 text-[11px] text-faint">Le détail est dans le scan, au-dessus.</p>
              )}
            </HudPop>
          );
        }
        return (
          <BriefTag
            key={it.key}
            icon={it.icon}
            label={it.label}
            tone={it.tone}
            word={it.word}
            text={it.text}
            color={it.color}
            wide={wide(n)}
            on={onScan && active === it.zone}
            onPointerDown={(ev) => onScan && ev.nativeEvent.stopImmediatePropagation()}
            onClick={() => (onScan ? onPick(active === it.zone ? null : it.zone) : setOpen(it.key))}
            onMouseEnter={() => desktop && onFocus(it.zone)}
            onMouseLeave={() => desktop && onFocus(null)}
          />
        );
      })}
    </div>
  );
}
