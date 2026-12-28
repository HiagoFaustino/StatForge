import { AlertTriangle, CheckCircle2, RotateCcw, Sparkles, Trophy, X } from 'lucide-react';
import type { LevelUpBannerData, ToastMessage } from '../context/StatForgeContext';
import { getAttributeTheme } from '../utils/attributes';

interface FeedbackToastsProps {
  toast: ToastMessage | null;
  onDismissToast: () => void;
  onPauseToast: () => void;
  onResumeToast: () => void;
  onUndoToast: () => void;
  levelUp: LevelUpBannerData | null;
  onDismissLevelUp: () => void;
}

export function FeedbackToasts({
  toast,
  onDismissToast,
  onPauseToast,
  onResumeToast,
  onUndoToast,
  levelUp,
  onDismissLevelUp,
}: FeedbackToastsProps) {
  return (
    <div
      className="pointer-events-none fixed inset-x-4 bottom-20 z-50 flex flex-col items-end gap-2 lg:inset-x-auto lg:bottom-6 lg:right-6 lg:w-[400px]"
      aria-live="polite"
    >
      {levelUp &&
        (() => {
          const theme = getAttributeTheme(levelUp.attributeSlug);
          return (
            <button
              type="button"
              data-testid="level-up-banner"
              onClick={onDismissLevelUp}
              className="pointer-events-auto flex w-full items-center gap-3 rounded-[14px] border bg-sf-elevated p-3.5 text-left shadow-sf-card"
              style={{
                borderColor: theme.color,
                boxShadow: theme.glow,
              }}
            >
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px]"
                style={{ backgroundColor: theme.softBg, color: theme.color }}
              >
                <Trophy className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-sf-disciplina-gold">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Level Up!
                </p>
                <p className="text-sm font-bold text-sf-text">
                  {levelUp.attributeName} avançou para Nível {levelUp.newLevel}
                </p>
              </div>
              <X className="h-4 w-4 shrink-0 text-sf-text-secondary" aria-hidden="true" />
            </button>
          );
        })()}

      {toast && (
        <div
          role="status"
          data-testid="feedback-toast"
          onMouseEnter={onPauseToast}
          onMouseLeave={onResumeToast}
          onFocusCapture={onPauseToast}
          onBlurCapture={onResumeToast}
          className="pointer-events-auto w-full overflow-hidden rounded-[12px] border border-sf-border-strong bg-sf-elevated shadow-sf-card"
          style={{
            borderLeftWidth: '3px',
            borderLeftColor:
              toast.tone === 'error'
                ? '#FF4D5A'
                : toast.tone === 'success'
                  ? '#22C55E'
                  : toast.accentColor ?? '#94A3B8',
          }}
        >
          <div className="flex items-center gap-2.5 p-3">
            {toast.tone === 'error' ? (
              <AlertTriangle className="h-4 w-4 shrink-0 text-sf-forca" aria-hidden="true" />
            ) : toast.tone === 'xp' ? (
              <Sparkles
                className="h-4 w-4 shrink-0"
                style={{ color: toast.accentColor ?? '#22D3EE' }}
                aria-hidden="true"
              />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-sf-energia" aria-hidden="true" />
            )}

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-sf-text">{toast.title}</p>
              {toast.subtitle && (
                <p className="mt-0.5 text-xs text-sf-text-secondary">{toast.subtitle}</p>
              )}
            </div>

            {toast.undoGoalId && (
              <button
                type="button"
                data-testid="toast-undo-btn"
                onClick={onUndoToast}
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center gap-1 rounded-[10px] border border-sf-border-strong bg-sf-surface px-3 text-xs font-bold text-sf-inteligencia transition-colors hover:border-sf-inteligencia"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Desfazer</span>
              </button>
            )}

            <button
              type="button"
              aria-label="Fechar notificação"
              onClick={onDismissToast}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] text-sf-text-secondary hover:text-sf-text"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
