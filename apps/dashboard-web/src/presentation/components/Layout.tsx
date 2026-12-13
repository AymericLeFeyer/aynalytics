// Cadre de l'app : celui de Vibe Design, avec la navigation et l'etat de la collecte de chaque site.
import { Compass, Gauge, Globe2, LayoutDashboard } from 'lucide-react';
import { AppShell, RefreshButton, SidebarSection, SourceRow, StatusRow, type NavItem } from 'vibe-design';
import { useSiteActivity } from '../../application/analytics/usecases/analyticsUseCases';
import { useSites } from '../../application/sites/usecases/siteUseCases';
import { useFilters } from '../hooks/useFilters';

const NAV: NavItem[] = [
  { to: '/', label: 'Contrôle', icon: Gauge, end: true },
  { to: '/apercu', label: 'Vue d’ensemble', short: 'Aperçu', icon: LayoutDashboard },
  { to: '/events', label: 'Explorer', icon: Compass },
  { to: '/sites', label: 'Sites', icon: Globe2, bottom: true },
];

/** Un site est « en retard » s'il n'a rien envoye depuis 48 h. */
export const STALE_MS = 48 * 3_600_000;

/** Etat de la collecte : dernier evenement recu par site (vert < 48 h, orange au-dela, gris si desactive). */
function Collecte() {
  const { data: sites } = useSites();
  const { data: activity } = useSiteActivity();
  const { refresh } = useFilters();
  const last = new Map((activity ?? []).map((a) => [a.siteId, a.lastTs]));
  return (
    <SidebarSection
      title="Collecte"
      action={<RefreshButton run={async () => refresh()} title="Actualiser les données" />}
    >
      {!sites?.length ? (
        <StatusRow label="Aucun site" value="—" />
      ) : (
        sites.map((site) =>
          site.active ? (
            <SourceRow key={site.id} label={site.name} at={last.get(site.id) ?? null} stale={STALE_MS} />
          ) : (
            <StatusRow
              key={site.id}
              label={site.name}
              value="désactivé"
              title="Site désactivé : la collecte est refusée"
            />
          ),
        )
      )}
    </SidebarSection>
  );
}

export function Layout() {
  const { refresh } = useFilters();
  // Attribution exigee par la licence CC BY 4.0 de la base de geolocalisation.
  const dbip = (
    <a
      href="https://db-ip.com"
      target="_blank"
      rel="noopener noreferrer"
      className="block text-[10.5px] text-faint hover:text-hud"
    >
      IP Geolocation by DB-IP
    </a>
  );
  return (
    <AppShell
      brand={{ name: 'Aynalytics', tagline: 'analytics maison', icon: '/logo.svg' }}
      nav={NAV}
      actions={<RefreshButton run={async () => refresh()} title="Actualiser les données" size={18} />}
      sidebar={
        <>
          <Collecte />
          <div className="pt-1">{dbip}</div>
        </>
      }
      more={dbip}
    />
  );
}
