import { useCallback, useMemo } from 'react';
import { useSites } from '../../application/sites/usecases/siteUseCases';

/** Nom lisible d'un site a partir de son id (les statistiques ne renvoient que l'id). */
export function useSiteNames(): (siteId: string) => string {
  const { data: sites } = useSites();
  const names = useMemo(() => new Map((sites ?? []).map((site) => [site.id, site.name])), [sites]);
  return useCallback(
    // Par securite : la suppression d un site efface ses evenements, mais le cache peut etre en retard.
    (siteId) => names.get(siteId) ?? (sites ? `Site inconnu (${siteId.slice(0, 8)})` : siteId),
    [names, sites],
  );
}

/** Couleur d'un site (palette categorielle de 8 couleurs, dans l'ordre de la liste des sites). */
export function useSiteColors(): (siteId: string) => string {
  const { data: sites } = useSites();
  const index = useMemo(() => new Map((sites ?? []).map((site, i) => [site.id, i])), [sites]);
  return useCallback((siteId) => `var(--site-${(index.get(siteId) ?? 7) % 8})`, [index]);
}
