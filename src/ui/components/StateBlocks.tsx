import { AlertTriangle, Cloud, HardDrive, Inbox, RefreshCw } from 'lucide-react';
import type { DataMode } from '../../core';

export function ModeBadge({ mode, compact = false }: { mode: DataMode; compact?: boolean }) {
  const isLocal = mode === 'local';
  return (
    <span
      data-testid="persistence-mode-badge"
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] ${
        isLocal
          ? 'border-sf-disciplina-gold/45 bg-sf-disciplina-gold/12 text-sf-disciplina-gold'
          : 'border-sf-inteligencia/45 bg-sf-inteligencia/12 text-sf-inteligencia'
      }`}
    >
      {isLocal ? (
        <HardDrive className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : (
        <Cloud className="h-3 w-3 shrink-0" aria-hidden="true" />
      )}
      <span>{isLocal ? (compact ? 'Local' : 'Modo Local') : compact ? 'Cloud' : 'Supabase Sync'}</span>
    </span>
  );
}

export function LoadingSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Carregando dados">
      <div className="h-44 rounded-[16px] border border-sf-border bg-sf-elevated/60" />
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <div className="h-28 rounded-[16px] border border-sf-border bg-sf-elevated/60" />
        <div className="h-28 rounded-[16px] border border-sf-border bg-sf-elevated/60" />
        <div className="h-28 rounded-[16px] border border-sf-border bg-sf-elevated/60" />
      </div>
      <div className="h-20 rounded-[12px] border border-sf-border bg-sf-elevated/50" />
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center rounded-[16px] border border-dashed border-sf-border-strong bg-sf-surface/60 px-5 py-8 text-center">
      <Inbox className="h-8 w-8 text-sf-text-muted" aria-hidden="true" />
      <h3 className="mt-3 text-[15px] font-semibold text-sf-text">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-sf-text-secondary">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 min-h-[44px] rounded-[12px] bg-sf-inteligencia px-4 text-sm font-bold text-sf-void transition-opacity hover:opacity-90"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-sf-forca/50 bg-sf-forca/10 p-4"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-sf-forca" aria-hidden="true" />
        <p className="text-sm font-medium text-sf-text">{message}</p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-sf-forca/45 bg-sf-surface px-3.5 text-xs font-semibold text-sf-forca"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tentar novamente</span>
        </button>
      )}
    </div>
  );
}
