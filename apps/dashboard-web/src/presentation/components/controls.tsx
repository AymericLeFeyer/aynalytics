// Petites briques d'interface propres a Aynalytics, dans le style Vibe Design : fenetre modale, confirmation,
// interrupteur, copie, variation, tableau de donnees (lignes cliquables ou depliables).
import { ArrowDownRight, ArrowUpRight, Check, ChevronRight, Copy } from 'lucide-react';
import type { ReactNode } from 'react';
import { Fragment, createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { HudPop, cx } from 'vibe-design';
import { variation } from '../../shared/format';

/** Fenetre modale : une fenetre HUD centree sur un voile ; Echap et la croix la ferment (sauf `locked`). */
export function Dialog({
  open,
  title,
  onClose,
  children,
  footer,
  wide,
  locked,
  color,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
  /** Ni Echap ni clic sur le voile : il faut passer par un bouton du pied. */
  locked?: boolean;
  color?: string;
}) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open || locked) return;
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close.current();
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [open, locked]);
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-black/55 p-3 backdrop-blur-sm sm:items-center"
      onClick={() => !locked && onClose()}
    >
      <div
        className={cx('w-full', wide ? 'max-w-[780px]' : 'max-w-[480px]')}
        onClick={(e) => e.stopPropagation()}
      >
        <HudPop
          title={title}
          color={color}
          onClose={locked ? undefined : onClose}
          className="w-full max-w-none !p-4 sm:!p-5"
        >
          <div className="max-h-[calc(100dvh-180px)] overflow-y-auto pr-0.5 text-sm">{children}</div>
          {footer && <div className="mt-4 flex flex-wrap justify-end gap-2">{footer}</div>}
        </HudPop>
      </div>
    </div>
  );
}

interface ConfirmRequest {
  title: string;
  body: ReactNode;
  okText: string;
  danger?: boolean;
}

const ConfirmContext = createContext<((request: ConfirmRequest) => Promise<boolean>) | null>(null);

/** Confirmation d'une action (suppression, regeneration de cle) : `await confirm({...})` renvoie le choix. */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<(ConfirmRequest & { resolve: (ok: boolean) => void }) | null>(null);
  const ask = useCallback(
    (request: ConfirmRequest) => new Promise<boolean>((resolve) => setPending({ ...request, resolve })),
    [],
  );
  const answer = (ok: boolean) => {
    pending?.resolve(ok);
    setPending(null);
  };
  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      <Dialog
        open={pending !== null}
        title={pending?.title ?? ''}
        color={pending?.danger ? 'var(--bad)' : undefined}
        onClose={() => answer(false)}
        footer={
          <>
            <button type="button" className="btn" onClick={() => answer(false)}>
              Annuler
            </button>
            <button
              type="button"
              autoFocus
              className={cx(
                'btn',
                pending?.danger ? 'border-bad/60 bg-bad/10 !text-bad hover:bg-bad/20' : 'btn-primary',
              )}
              onClick={() => answer(true)}
            >
              {pending?.okText}
            </button>
          </>
        }
      >
        <div className="text-muted">{pending?.body}</div>
      </Dialog>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error('useConfirm doit etre utilise dans <ConfirmProvider>');
  return confirm;
}

/** Interrupteur marche / arret. */
export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx(
        'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition disabled:opacity-50',
        checked ? 'border-hud/60 bg-hud/25' : 'border-line bg-panel-2',
      )}
    >
      <span
        className={cx(
          'absolute h-3.5 w-3.5 rounded-full transition-all',
          checked ? 'left-[18px] bg-hud shadow-[0_0_8px_var(--hud)]' : 'left-[2px] bg-faint',
        )}
      />
    </button>
  );
}

/** Bouton qui copie un texte (cle, extrait de code). */
export function CopyButton({
  text,
  label = 'Copier',
  className,
}: {
  text: string;
  label?: string;
  className?: string;
}) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      toast.success('Copié dans le presse-papiers');
      setTimeout(() => setDone(false), 1500);
    } catch {
      toast.error('Copie impossible : sélectionne le texte à la main');
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={label}
      title={label}
      className={cx('shrink-0 text-muted transition hover:text-hud', className)}
    >
      {done ? <Check size={14} /> : <Copy size={14} />}
    </button>
  );
}

/** Texte en police mono avec son bouton de copie. */
export function CopyCode({ text, className }: { text: string; className?: string }) {
  return (
    <span
      className={cx(
        'inline-flex max-w-full items-center gap-1.5 rounded bg-panel-2 px-1.5 py-0.5',
        className,
      )}
    >
      <code className="min-w-0 truncate font-mono text-[12px] text-text/90">{text}</code>
      <CopyButton text={text} />
    </span>
  );
}

/** Variation par rapport a la periode precedente (« +12 % », « nouveau », « = »). */
export function Delta({
  current,
  previous,
  suffix,
  className,
}: {
  current: number;
  previous: number | undefined;
  suffix?: string;
  className?: string;
}) {
  const delta = variation(current, previous ?? 0);
  if (delta === null) return <span className={cx('text-xs text-muted', className)}>nouveau</span>;
  if (Math.round(delta) === 0)
    return <span className={cx('num text-xs text-muted', className)}>={suffix ? ` ${suffix}` : ''}</span>;
  const up = delta > 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cx('num inline-flex items-center gap-0.5 text-xs', up ? 'text-good' : 'text-bad', className)}
    >
      <Icon size={12} />
      {up ? '+' : '−'}
      {Math.abs(delta).toFixed(0)} %{suffix ? <span className="ml-1 text-muted">{suffix}</span> : null}
    </span>
  );
}

export interface Column<T> {
  key: string;
  title: ReactNode;
  render: (row: T) => ReactNode;
  align?: 'left' | 'right';
  /** classes de la cellule (largeur, troncature) */
  className?: string;
}

/**
 * Tableau de donnees : en-tete en petites capitales, lignes cliquables (`onRowClick`) ou depliables (`expand`).
 * Defile horizontalement si la place manque.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  expand,
  empty = 'Aucune donnée',
  loading,
  minWidth,
}: {
  columns: Column<T>[];
  rows: T[] | undefined;
  rowKey: (row: T) => string | number;
  onRowClick?: (row: T) => void;
  expand?: (row: T) => ReactNode;
  empty?: ReactNode;
  loading?: boolean;
  minWidth?: number;
}) {
  const [open, setOpen] = useState<Set<string | number>>(new Set());
  const toggle = (key: string | number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  const span = columns.length + (expand ? 1 : 0);
  return (
    <div className={cx('overflow-x-auto transition-opacity', loading && rows && 'opacity-60')}>
      <table className="w-full border-collapse text-[13px]" style={minWidth ? { minWidth } : undefined}>
        <thead>
          <tr className="border-b border-line">
            {expand && <th className="w-7" />}
            {columns.map((c) => (
              <th
                key={c.key}
                className={cx(
                  'label whitespace-nowrap px-2 py-2 font-normal !text-[9.5px] first:pl-0 last:pr-0',
                  c.align === 'right' ? 'text-right' : 'text-left',
                )}
              >
                {c.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {!rows?.length ? (
            <tr>
              <td colSpan={span} className="py-6 text-center text-muted">
                {loading && !rows ? 'Chargement…' : empty}
              </td>
            </tr>
          ) : (
            rows.map((row) => {
              const key = rowKey(row);
              const isOpen = open.has(key);
              const click = expand ? () => toggle(key) : onRowClick ? () => onRowClick(row) : undefined;
              return (
                <Fragment key={key}>
                  <tr
                    onClick={click}
                    className={cx(
                      'border-b border-line-soft last:border-0',
                      click && 'cursor-pointer transition hover:bg-hud/5',
                      isOpen && 'bg-hud/5',
                    )}
                  >
                    {expand && (
                      <td className="w-7 py-2 text-faint">
                        <ChevronRight
                          size={14}
                          className={cx('transition-transform', isOpen && 'rotate-90 text-hud')}
                        />
                      </td>
                    )}
                    {columns.map((c) => (
                      <td
                        key={c.key}
                        className={cx(
                          'px-2 py-2 align-middle first:pl-0 last:pr-0',
                          c.align === 'right' && 'num whitespace-nowrap text-right',
                          c.className,
                        )}
                      >
                        {c.render(row)}
                      </td>
                    ))}
                  </tr>
                  {expand && isOpen && (
                    <tr className="border-b border-line-soft">
                      <td colSpan={span} className="pb-4 pt-1">
                        {expand(row)}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

/** Barre de part (0–1) sous une valeur de tableau. */
export function ShareBar({ value, color = 'var(--hud)' }: { value: number; color?: string }) {
  return (
    <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-line-soft">
      <div
        className="h-full rounded-full"
        style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, background: color, opacity: 0.85 }}
      />
    </div>
  );
}

/** Champ de formulaire : libelle, contenu, aide ou erreur. */
export function Field({
  label,
  htmlFor,
  help,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  help?: ReactNode;
  error?: string | null;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="label block">
        {label}
      </label>
      {children}
      {error ? (
        <span className="block text-xs text-bad">{error}</span>
      ) : (
        help && <span className="block text-xs text-muted">{help}</span>
      )}
    </div>
  );
}
