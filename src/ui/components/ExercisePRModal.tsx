import { useEffect, useState } from 'react';
import { Loader2, Trash2, Trophy, X } from 'lucide-react';
import type {
  DateKey,
  ExerciseEvolutionRow,
  UpsertExercisePRInput,
} from '../../core';

interface ExercisePRModalProps {
  open: boolean;
  row: ExerciseEvolutionRow | null;
  defaultDate: DateKey;
  onClose: () => void;
  onSave: (input: UpsertExercisePRInput) => Promise<void>;
  onDeleteManualPR: (exerciseKey: string, mode: 'weight' | 'reps') => Promise<void>;
}

export function ExercisePRModal({
  open,
  row,
  defaultDate,
  onClose,
  onSave,
  onDeleteManualPR,
}: ExercisePRModalProps) {
  const [prValue, setPrValue] = useState('');
  const [prReps, setPrReps] = useState('');
  const [achievedDate, setAchievedDate] = useState(defaultDate);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !row) return;
    setError(null);
    setPrValue(String(row.manualPR ? row.manualPR.prValue : row.personalRecord));
    setPrReps(
      row.mode === 'weight' && row.manualPR?.prReps
        ? String(row.manualPR.prReps)
        : row.mode === 'weight' && row.personalRecordReps
          ? String(row.personalRecordReps)
          : '',
    );
    setAchievedDate(row.manualPR?.achievedDate ?? defaultDate);
    setNotes(row.manualPR?.notes ?? '');
  }, [open, row, defaultDate]);

  if (!open || !row) return null;

  const isWeight = row.mode === 'weight';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const val = Number(prValue.replace(',', '.'));
    if (!Number.isFinite(val) || val <= 0 || val > 1000) {
      setError(
        isWeight
          ? 'Informe uma carga válida (0.5–1000 kg).'
          : 'Informe repetições válidas (1–1000).',
      );
      return;
    }

    let parsedReps: number | null = null;
    if (isWeight && prReps.trim() !== '') {
      const r = Number(prReps);
      if (!Number.isInteger(r) || r < 1 || r > 1000) {
        setError('Repetições do PR inválidas (1–1000).');
        return;
      }
      parsedReps = r;
    }

    setSaving(true);
    try {
      await onSave({
        exerciseName: row.exerciseName,
        mode: row.mode,
        prValue: val,
        prReps: isWeight ? parsedReps : null,
        achievedDate: achievedDate || null,
        notes: notes.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar PR.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    if (!row.manualPR) return;
    setSaving(true);
    try {
      await onDeleteManualPR(row.exerciseKey, row.mode);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao remover PR manual.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-sf-void/75 backdrop-blur-sm md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pr-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-[20px] border border-sf-border-strong bg-sf-surface shadow-sf-card md:max-w-[440px] md:rounded-[16px]">
        <div className="flex justify-center pt-2.5 md:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-sf-border-strong" />
        </div>

        <div className="flex items-center justify-between border-b border-sf-border px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <Trophy className="h-[18px] w-[18px] shrink-0 text-sf-energia" aria-hidden="true" />
            <h2 id="pr-modal-title" className="truncate text-base font-bold text-sf-text">
              Editar PR — {row.exerciseName}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Fechar modal"
            disabled={saving}
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] text-sf-text-secondary hover:bg-sf-elevated hover:text-sf-text"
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

          <p className="text-xs leading-relaxed text-sf-text-secondary">
            Defina seu recorde pessoal manualmente. A tabela sempre exibe o{' '}
            <strong className="text-sf-text">maior valor</strong> entre o PR manual e as sessões
            registradas — sem alterar metas, XP ou Disciplina.
          </p>

          <div className={`grid gap-3 ${isWeight ? 'grid-cols-2' : 'grid-cols-1'}`}>
            <div>
              <label
                htmlFor="pr-value-input"
                className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-sf-text-secondary"
              >
                {isWeight ? 'Carga PR (kg)' : 'Máximo de Reps'}
              </label>
              <input
                id="pr-value-input"
                data-testid="pr-value-input"
                type="number"
                min={isWeight ? 0.5 : 1}
                step={isWeight ? '0.5' : '1'}
                max={1000}
                value={prValue}
                onChange={(e) => setPrValue(e.target.value)}
                className="min-h-[44px] w-full rounded-[12px] border border-sf-border bg-sf-void px-3 font-mono text-sm font-bold tabular-nums text-sf-text focus:border-sf-energia focus:outline-none"
              />
            </div>

            {isWeight && (
              <div>
                <label
                  htmlFor="pr-reps-input"
                  className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-sf-text-secondary"
                >
                  Reps (opcional)
                </label>
                <input
                  id="pr-reps-input"
                  data-testid="pr-reps-input"
                  type="number"
                  min={1}
                  max={1000}
                  step={1}
                  value={prReps}
                  onChange={(e) => setPrReps(e.target.value)}
                  placeholder="Ex.: 3"
                  className="min-h-[44px] w-full rounded-[12px] border border-sf-border bg-sf-void px-3 font-mono text-sm tabular-nums text-sf-text focus:border-sf-energia focus:outline-none"
                />
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="pr-date-input"
              className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-sf-text-secondary"
            >
              Data do recorde (opcional)
            </label>
            <input
              id="pr-date-input"
              type="date"
              value={achievedDate}
              onChange={(e) => setAchievedDate(e.target.value)}
              className="min-h-[44px] w-full rounded-[12px] border border-sf-border bg-sf-void px-3 font-mono text-sm text-sf-text"
            />
          </div>

          <div>
            <label
              htmlFor="pr-notes-input"
              className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-sf-text-secondary"
            >
              Observação (opcional)
            </label>
            <input
              id="pr-notes-input"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex.: Pausa no peito, cinto..."
              className="min-h-[44px] w-full rounded-[12px] border border-sf-border bg-sf-void px-3 text-sm text-sf-text placeholder:text-sf-text-muted"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sf-border pt-3">
            {row.manualPR ? (
              <button
                type="button"
                data-testid="pr-delete-btn"
                disabled={saving}
                onClick={() => void handleRemove()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border border-sf-forca/45 bg-sf-forca/10 px-3 text-xs font-semibold text-sf-forca hover:bg-sf-forca/20 disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Limpar PR manual</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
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
                data-testid="pr-save-btn"
                disabled={saving}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[12px] bg-sf-energia px-4 text-sm font-bold text-sf-void disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{saving ? 'Salvando...' : 'Salvar PR'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
