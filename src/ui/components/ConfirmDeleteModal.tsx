import { AlertTriangle } from 'lucide-react';

interface ConfirmDeleteModalProps {
  open: boolean;
  title: string;
  description: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDeleteModal({
  open,
  title,
  description,
  busy = false,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-sf-void/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
    >
      <div className="w-full max-w-[400px] rounded-[16px] border border-sf-forca/45 bg-sf-surface p-5 shadow-sf-card">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-sf-forca/15 text-sf-forca">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="confirm-delete-title" className="text-base font-bold text-sf-text">
              {title}
            </h2>
            <p className="mt-1 text-sm text-sf-text-secondary">{description}</p>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="min-h-[44px] rounded-[12px] border border-sf-border-strong bg-sf-elevated px-4 text-sm font-semibold text-sf-text"
          >
            Cancelar
          </button>
          <button
            type="button"
            data-testid="confirm-delete-btn"
            disabled={busy}
            onClick={onConfirm}
            className="min-h-[44px] rounded-[12px] bg-sf-forca px-4 text-sm font-bold text-sf-void disabled:opacity-60"
          >
            {busy ? 'Excluindo...' : 'Excluir'}
          </button>
        </div>
      </div>
    </div>
  );
}
