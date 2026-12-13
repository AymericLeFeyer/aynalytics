import { X } from 'lucide-react';
import type { FormEvent, KeyboardEvent } from 'react';
import { useEffect, useState } from 'react';
import type { Site, SiteInput } from '../../domain/sites/entities/Site';
import { Dialog, Field } from './controls';

interface Props {
  open: boolean;
  site?: Site;
  submitting: boolean;
  onCancel: () => void;
  onSubmit: (input: SiteInput) => void;
}

const ORIGIN_RE = /^https?:\/\/(\*\.)?[a-z0-9.-]+(:\d+)?\/?$/i;

/** Creation / modification d'un site : nom et origines autorisees (saisies une a une, Entree, virgule ou espace). */
export function SiteDialog({ open, site, submitting, onCancel, onSubmit }: Props) {
  const [name, setName] = useState('');
  const [origins, setOrigins] = useState<string[]>([]);
  const [draft, setDraft] = useState('');
  const [errors, setErrors] = useState<{ name?: string; origins?: string }>({});

  useEffect(() => {
    if (!open) return;
    setName(site?.name ?? '');
    setOrigins(site?.allowedOrigins ?? []);
    setDraft('');
    setErrors({});
  }, [open, site]);

  /** Ajoute la saisie en cours (plusieurs origines separees par des virgules ou des espaces). */
  const commit = (text = draft) => {
    const parts = text
      .split(/[,\s]+/)
      .map((o) => o.trim())
      .filter(Boolean);
    if (!parts.length) return origins;
    const next = [...origins, ...parts.filter((p) => !origins.includes(p))];
    setOrigins(next);
    setDraft('');
    return next;
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',' || e.key === ' ') {
      e.preventDefault();
      commit();
    } else if (e.key === 'Backspace' && !draft && origins.length) {
      setOrigins(origins.slice(0, -1));
    }
  };

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    const all = commit();
    const trimmed = name.trim();
    const invalid = all.find((o) => !ORIGIN_RE.test(o.trim()));
    const next = {
      name: !trimmed ? 'Le nom est obligatoire' : trimmed.length > 100 ? '100 caractères au plus' : undefined,
      origins: invalid ? `Origine invalide : ${invalid}` : undefined,
    };
    setErrors(next);
    if (next.name || next.origins) return;
    onSubmit({ name: trimmed, allowedOrigins: all });
  };

  return (
    <Dialog
      open={open}
      title={site ? `Modifier ${site.name}` : 'Nouveau site'}
      onClose={onCancel}
      footer={
        <>
          <button type="button" className="btn" onClick={onCancel}>
            Annuler
          </button>
          <button type="submit" form="site-form" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Enregistrement…' : site ? 'Enregistrer' : 'Créer'}
          </button>
        </>
      }
    >
      <form id="site-form" className="space-y-4" onSubmit={submit} noValidate>
        <Field label="Nom" htmlFor="site-name" error={errors.name}>
          <input
            id="site-name"
            className="w-full"
            placeholder="Mon blog"
            autoFocus
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field
          label="Origines autorisées"
          htmlFor="site-origins"
          error={errors.origins}
          help="Seuls ces domaines pourront envoyer des données depuis un navigateur. Ex : https://monsite.fr, https://*.monsite.fr, http://localhost:5173"
        >
          <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-line bg-panel-2 px-2 py-1.5 focus-within:border-hud">
            {origins.map((o) => (
              <span
                key={o}
                className={
                  ORIGIN_RE.test(o)
                    ? 'chip border-line !text-[12px] text-text/90'
                    : 'chip border-bad/60 !text-[12px] text-bad'
                }
              >
                {o}
                <button
                  type="button"
                  aria-label={`Retirer ${o}`}
                  className="text-muted hover:text-text"
                  onClick={() => setOrigins(origins.filter((x) => x !== o))}
                >
                  <X size={12} />
                </button>
              </span>
            ))}
            <input
              id="site-origins"
              className="min-w-[180px] flex-1 !border-0 !bg-transparent !p-1 !shadow-none"
              placeholder={origins.length ? '' : 'https://monsite.fr'}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onKey}
              onBlur={() => commit()}
              onPaste={(e) => {
                const text = e.clipboardData.getData('text');
                if (/[,\s]/.test(text.trim())) {
                  e.preventDefault();
                  commit(draft + text);
                }
              }}
            />
          </div>
        </Field>
      </form>
    </Dialog>
  );
}
