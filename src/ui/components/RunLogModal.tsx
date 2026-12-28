import { useEffect, useState } from 'react';
import { Check, Loader2, Minus, X } from 'lucide-react';
import {
  calculatePaceSecPerKm,
  formatPace,
  type DateKey,
} from '../../core';

interface RunLogModalProps {
  open: boolean;
  defaultDate: DateKey;
  minTargetKm: number;
  onClose: () => void;
  onSave: (payload: {
    runDate: DateKey;
    distanceKm: number;
    durationMinutes: number;
    notes: string | null;
  }) => Promise<void>;
}

export function RunLogModal({
  open,
  defaultDate,
  minTargetKm,
  onClose,
  onSave,
}: RunLogModalProps) {
  const [runDate, setRunDate] = useState(defaultDate);
  const [distanceKm, setDistanceKm] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setRunDate(defaultDate);
    setDistanceKm('');
    setDurationMinutes('');
    setNotes('');
    setError(null);
  }, [open, defaultDate]);

  if (!open) return null;

  const parsedDist = Number(distanceKm.replace(',', '.'));
  const parsedDur = Number(durationMinutes.replace(',', '.'));
  const validPreview =
    Number.isFinite(parsedDist) &&
    parsedDist > 0 &&
    Number.isFinite(parsedDur) &&
    parsedDur > 0;
  const pacePreview = validPreview ? formatPace(calculatePaceSecPerKm(parsedDist, parsedDur)) : '--:-- /km';
  const metTarget = validPreview && parsedDist >= minTargetKm;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validPreview) {
      setError('Informe distância (km) e duração (min) válidas.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        runDate,
        distanceKm: parsedDist,
        durationMinutes: parsedDur,
        notes: notes.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar corrida.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-sf-void/75 backdrop-blur-sm md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="run-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-[20px] border border-sf-border-strong bg-sf-surface shadow-sf-card md:max-w-[460px] md:rounded-[16px]">
        <div className="flex justify-center pt-2.5 md:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-sf-border-strong" />
        </div>

        <div className="flex items-center justify-between border-b border-sf-border px-4 py-3 sm:px-5">
          <h2 id="run-modal-title" className="text-base font-bold text-sf-text">
            Registrar Corrida (Livre)
          </h2>
          <button
            type="button"
            aria-label="Fechar modal"
            disabled={saving}
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-[10px] text-sf-text-secondary hover:bg-sf-elevated hover:text-sf-text"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-4 py-4 sm:px-5">
          {error && (
            <div
              role="alert"
              className="rounded-[10px] border border-sf-forca/50 bg-sf-forca/10 px-3 py-2 text-xs font-medium text-sf-forca"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="run-date-input"
              className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-sf-text-secondary"
            >
              Data
            </label>
            <input
              id="run-date-input"
              type="date"
              value={runDate}
              onChange={(e) => setRunDate(e.target.value)}
              className="min-h-[44px] w-full rounded-[12px] border border-sf-border bg-sf-void px-3 font-mono text-sm text-sf-text"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="run-distance-input"
                className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-sf-text-secondary"
              >
                Distância (km)
              </label>
              <input
                id="run-distance-input"
                data-testid="run-distance-input"
                type="number"
                min={0.1}
                step="0.1"
                max={300}
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                placeholder="5.0"
                className="min-h-[44px] w-full rounded-[12px] border border-sf-border bg-sf-void px-3 font-mono text-sm tabular-nums text-sf-text"
              />
            </div>

            <div>
              <label
                htmlFor="run-duration-input"
                className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-sf-text-secondary"
              >
                Duração (min)
              </label>
              <input
                id="run-duration-input"
                data-testid="run-duration-input"
                type="number"
                min={1}
                step="0.5"
                max={1440}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                placeholder="27"
                className="min-h-[44px] w-full rounded-[12px] border border-sf-border bg-sf-void px-3 font-mono text-sm tabular-nums text-sf-text"
              />
            </div>
          </div>

          {/* Live pace & target preview */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-sf-border bg-sf-void/70 px-3.5 py-2.5 text-xs">
            <div>
              <span className="text-sf-text-secondary">Pace calculado: </span>
              <span
                data-testid="run-pace-preview"
                className="font-mono font-bold tabular-nums text-sf-energia"
              >
                {pacePreview}
              </span>
            </div>
            {validPreview && (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-semibold ${
                  metTarget
                    ? 'border-sf-energia/45 bg-sf-energia/15 text-sf-energia'
                    : 'border-slate-500/40 bg-slate-500/15 text-slate-300'
                }`}
              >
                {metTarget ? (
                  <Check className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <Minus className="h-3 w-3" aria-hidden="true" />
                )}
                {metTarget
                  ? `Meta mínima (${minTargetKm} km) batida`
                  : `Abaixo da meta (${minTargetKm} km)`}
              </span>
            )}
          </div>

          <div>
            <label
              htmlFor="run-notes-input"
              className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-sf-text-secondary"
            >
              Observação (opcional)
            </label>
            <textarea
              id="run-notes-input"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Percurso, clima, ritmo..."
              className="w-full rounded-[12px] border border-sf-border bg-sf-void px-3.5 py-2 text-sm text-sf-text placeholder:text-sf-text-muted"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-sf-border pt-3">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="min-h-[44px] rounded-[12px] border border-sf-border-strong bg-sf-elevated px-4 text-sm font-semibold text-sf-text"
            >
              Cancelar
            </button>
            <button
              type="submit"
              data-testid="run-save-btn"
              disabled={saving}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[12px] bg-sf-energia px-4 text-sm font-bold text-sf-void disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{saving ? 'Salvando...' : 'Salvar corrida'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
