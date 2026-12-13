// Gestion des sites : creation, origines autorisees, activation, cle secrete, integration, suppression.
import { Code2, KeyRound, Pencil, Plus, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Empty, Notice, PageHeader, Panel, StatusDot, ago, type HudTone } from 'vibe-design';
import { useSiteActivity } from '../../application/analytics/usecases/analyticsUseCases';
import {
  useCreateSite,
  useDeleteSite,
  useRotateSiteSecret,
  useSites,
  useUpdateSite,
} from '../../application/sites/usecases/siteUseCases';
import type { Site, SiteInput } from '../../domain/sites/entities/Site';
import { formatDateTime, formatInt } from '../../shared/format';
import { CopyCode, Dialog, Switch, useConfirm } from '../components/controls';
import { IntegrationSnippet } from '../components/IntegrationSnippet';
import { collectTone } from '../components/GlobeScan';
import { SiteDialog } from '../components/SiteDialog';
import { useSiteColors } from '../hooks/useSiteNames';

type FormState = { mode: 'create' } | { mode: 'edit'; site: Site } | null;
interface SecretState {
  site: Site;
  secretKey: string;
}

function IconButton({
  label,
  onClick,
  children,
  danger,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={danger ? 'btn !px-2 hover:!border-bad/60 hover:!text-bad' : 'btn !px-2'}
    >
      {children}
    </button>
  );
}

export function SitesPage() {
  const sites = useSites();
  const { data: activity } = useSiteActivity();
  const createSite = useCreateSite();
  const updateSite = useUpdateSite();
  const rotateSecret = useRotateSiteSecret();
  const deleteSite = useDeleteSite();
  const confirm = useConfirm();
  const siteColor = useSiteColors();

  const [form, setForm] = useState<FormState>(null);
  const [secret, setSecret] = useState<SecretState | null>(null);
  const [snippetFor, setSnippetFor] = useState<Site | null>(null);

  const onError = (err: Error) => void toast.error(err.message);
  const stats = new Map((activity ?? []).map((a) => [a.siteId, a]));

  const submit = (input: SiteInput) => {
    if (form?.mode === 'edit') {
      updateSite.mutate(
        { id: form.site.id, patch: input },
        { onSuccess: () => (setForm(null), void toast.success('Site mis à jour')), onError },
      );
    } else {
      createSite.mutate(input, { onSuccess: (created) => (setForm(null), setSecret(created)), onError });
    }
  };

  const confirmRotate = async (site: Site) => {
    const ok = await confirm({
      title: `Régénérer la clé secrète de ${site.name} ?`,
      body: 'L’ancienne clé cessera de fonctionner (envois serveur uniquement, le SDK navigateur n’est pas impacté).',
      okText: 'Régénérer',
    });
    if (ok)
      rotateSecret.mutate(site.id, { onSuccess: ({ secretKey }) => setSecret({ site, secretKey }), onError });
  };

  const confirmDelete = async (site: Site) => {
    const ok = await confirm({
      title: `Supprimer ${site.name} ?`,
      body: 'Le site et TOUS ses événements seront définitivement supprimés.',
      okText: 'Supprimer',
      danger: true,
    });
    if (ok)
      deleteSite.mutate(site.id, {
        onSuccess: ({ deletedEvents }) =>
          void toast.success(`Site supprimé (${formatInt(deletedEvents)} événements)`),
        onError,
      });
  };

  return (
    <div className="space-y-5 lg:space-y-4">
      <PageHeader
        kicker="Gestion"
        title="Sites autorisés"
        right={
          <button type="button" className="btn btn-primary" onClick={() => setForm({ mode: 'create' })}>
            <Plus size={15} />
            Nouveau site
          </button>
        }
      />
      {sites.isLoading ? (
        <Empty>Chargement…</Empty>
      ) : sites.error ? (
        <Notice tone="warn">Impossible de charger les sites : {sites.error.message}</Notice>
      ) : !sites.data?.length ? (
        <Empty>Aucun site : crée-en un pour obtenir une clé de tracking.</Empty>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2 [&>*]:min-w-0">
          {sites.data.map((site) => {
            const a = stats.get(site.id);
            const tone: HudTone = collectTone(site, a?.lastTs);
            return (
              <Panel
                key={site.id}
                accent={siteColor(site.id)}
                title={site.name}
                right={
                  <Switch
                    label={
                      site.active ? 'Actif : désactiver la collecte' : 'Désactivé : réactiver la collecte'
                    }
                    checked={site.active}
                    onChange={(checked) =>
                      updateSite.mutate({ id: site.id, patch: { active: checked } }, { onError })
                    }
                  />
                }
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <StatusDot tone={tone} size={7} />
                      {!site.active
                        ? 'Collecte désactivée'
                        : a?.lastTs
                          ? `Dernier événement ${ago(a.lastTs)}`
                          : 'Aucun événement reçu'}
                    </span>
                    {a && site.active && <span className="num">{formatInt(a.recent)} sur 24 h</span>}
                    <span className="ml-auto">Créé le {formatDateTime(site.createdAt)}</span>
                  </div>
                  <div>
                    <div className="label mb-1 !text-[9.5px]">Clé publique</div>
                    <CopyCode text={site.publicKey} />
                  </div>
                  <div>
                    <div className="label mb-1 !text-[9.5px]">Origines autorisées</div>
                    {site.allowedOrigins.length ? (
                      <div className="flex flex-wrap gap-1">
                        {site.allowedOrigins.map((o) => (
                          <span key={o} className="chip border-line !text-[12px] text-text/85">
                            {o}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-muted">serveur uniquement</span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2 border-t border-line-soft pt-3">
                    <button type="button" className="btn" onClick={() => setSnippetFor(site)}>
                      <Code2 size={14} />
                      Intégration
                    </button>
                    <span className="ml-auto flex gap-2">
                      <IconButton label="Modifier" onClick={() => setForm({ mode: 'edit', site })}>
                        <Pencil size={14} />
                      </IconButton>
                      <IconButton label="Régénérer la clé secrète" onClick={() => void confirmRotate(site)}>
                        <KeyRound size={14} />
                      </IconButton>
                      <IconButton label="Supprimer" danger onClick={() => void confirmDelete(site)}>
                        <Trash2 size={14} />
                      </IconButton>
                    </span>
                  </div>
                </div>
              </Panel>
            );
          })}
        </div>
      )}

      <SiteDialog
        open={form !== null}
        site={form?.mode === 'edit' ? form.site : undefined}
        submitting={createSite.isPending || updateSite.isPending}
        onCancel={() => setForm(null)}
        onSubmit={submit}
      />

      <Dialog
        open={secret !== null}
        title={`Clé secrète de ${secret?.site.name ?? ''}`}
        wide
        locked
        color="var(--warn)"
        onClose={() => setSecret(null)}
        footer={
          <button type="button" className="btn btn-primary" onClick={() => setSecret(null)}>
            J’ai copié la clé
          </button>
        }
      >
        {secret && (
          <div className="space-y-3">
            <Notice tone="warn">
              <b>Cette clé ne sera plus jamais affichée.</b> Elle sert uniquement aux envois serveur-à-serveur
              : ne la mets jamais dans du code front.
            </Notice>
            <CopyCode text={secret.secretKey} className="w-full justify-between" />
            <IntegrationSnippet site={secret.site} secretKey={secret.secretKey} />
          </div>
        )}
      </Dialog>

      <Dialog
        open={snippetFor !== null}
        title={`Intégrer ${snippetFor?.name ?? ''}`}
        wide
        onClose={() => setSnippetFor(null)}
      >
        {snippetFor && <IntegrationSnippet site={snippetFor} />}
      </Dialog>
    </div>
  );
}
