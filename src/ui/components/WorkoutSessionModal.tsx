import { useEffect, useState } from 'react';
import { Loader2, Plus, Trash2, X } from 'lucide-react';
import type {
  CreateWorkoutEntryInput,
  DateKey,
  ExerciseMode,
  WorkoutSessionWithEntries,
} from '../../core';

interface DraftEntry {
  id: string;
  exerciseName: string;
  mode: ExerciseMode;
  sets: string;
  reps: string;
  weightKg: string;
}

interface WorkoutSessionModalProps {
  open: boolean;
  defaultDate: DateKey;
  editingSession?: WorkoutSessionWithEntries | null;
  knownExercises: string[];
  onClose: () => void;
  onSave: (payload: {
    sessionDate: DateKey;
    title: string;
    notes: string | null;
    entries: CreateWorkoutEntryInput[];
  }) => Promise<void>;
}

function makeDraft(): DraftEntry {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    exerciseName: '',
    mode: 'weight',
    sets: '3',
    reps: '10',
    weightKg: '',
  };
}

export function WorkoutSessionModal({
  open,
  defaultDate,
  editingSession = null,
  knownExercises,
  onClose,
  onSave,
}: WorkoutSessionModalProps) {
  const [sessionDate, setSessionDate] = useState(defaultDate);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [entries, setEntries] = useState<DraftEntry[]>([makeDraft()]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingSession) {
      setSessionDate(editingSession.sessionDate);
      setTitle(editingSession.title);
      setNotes(editingSession.notes ?? '');
      setEntries(
        editingSession.entries.length > 0
          ? editingSession.entries.map((entry) => ({
              id: entry.id,
              exerciseName: entry.exerciseName,
              mode: entry.mode,
              sets: String(entry.sets),
              reps: String(entry.reps),
              weightKg: entry.weightKg !== null ? String(entry.weightKg) : '',
            }))
          : [makeDraft()],
      );
    } else {
      setSessionDate(defaultDate);
      setTitle('');
      setNotes('');
      setEntries([makeDraft()]);
    }
  }, [open, defaultDate, editingSession]);

  if (!open) return null;

  const updateEntry = (id: string, patch: Partial<DraftEntry>) => {
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 2) {
      setError('Informe um nome para a sessão (mínimo 2 caracteres).');
      return;
    }

    const parsedEntries: CreateWorkoutEntryInput[] = [];
    for (let i = 0; i < entries.length; i += 1) {
      const d = entries[i];
      const name = d.exerciseName.trim();
      const sets = Number(d.sets);
      const reps = Number(d.reps);
      if (name.length < 2) {
        setError(`Exercício ${i + 1}: informe o nome.`);
        return;
      }
      if (!Number.isInteger(sets) || sets < 1) {
        setError(`Exercício "${name}": séries inválidas.`);
        return;
      }
      if (!Number.isInteger(reps) || reps < 1) {
        setError(`Exercício "${name}": repetições inválidas.`);
        return;
      }
      if (d.mode === 'weight') {
        const w = Number(d.weightKg.replace(',', '.'));
        if (!Number.isFinite(w) || w <= 0) {
          setError(`Exercício "${name}": informe a carga em kg.`);
          return;
        }
        parsedEntries.push({
          exerciseName: name,
          mode: 'weight',
          sets,
          reps,
          weightKg: w,
          sortOrder: i,
        });
      } else {
        parsedEntries.push({
          exerciseName: name,
          mode: 'reps',
          sets,
          reps,
          weightKg: null,
          sortOrder: i,
        });
      }
    }

    setSaving(true);
    try {
      await onSave({
        sessionDate,
        title: trimmedTitle,
        notes: notes.trim() || null,
        entries: parsedEntries,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar treino.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-sf-void/75 backdrop-blur-sm md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="workout-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[20px] border border-sf-border-strong bg-sf-surface shadow-sf-card md:max-w-[580px] md:rounded-[16px]">
        <div className="flex justify-center pt-2.5 md:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-sf-border-strong" />
        </div>

        <div className="flex items-center justify-between border-b border-sf-border px-4 py-3 sm:px-5">
          <h2 id="workout-modal-title" className="text-base font-bold text-sf-text">
            {editingSession ? 'Editar Treino (Livre)' : 'Registrar Treino (Livre)'}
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

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-y-auto">
          <datalist id="known-exercises-list">
            {knownExercises.map((ex) => (
              <option key={ex} value={ex} />
            ))}
          </datalist>

          <div className="space-y-4 px-3 py-4 sm:px-5">
            {error && (
              <div
                role="alert"
                className="rounded-[10px] border border-sf-forca/50 bg-sf-forca/10 px-3 py-2 text-xs font-medium text-sf-forca"
              >
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label
                  htmlFor="workout-title-input"
                  className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-sf-text-secondary"
                >
                  Nome do treino
                </label>
                <input
                  id="workout-title-input"
                  data-testid="workout-title-input"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex.: Treino A — Superior"
                  className="min-h-[44px] w-full rounded-[12px] border border-sf-border bg-sf-void px-3.5 text-sm text-sf-text placeholder:text-sf-text-muted focus:border-sf-forca focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="workout-date-input"
                  className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-sf-text-secondary"
                >
                  Data
                </label>
                <input
                  id="workout-date-input"
                  type="date"
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  className="min-h-[44px] w-full rounded-[12px] border border-sf-border bg-sf-void px-3 text-sm font-mono text-sf-text focus:border-sf-forca focus:outline-none"
                />
              </div>
            </div>

            {/* Exercises list */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-[0.06em] text-sf-text-secondary">
                  Exercícios ({entries.length})
                </span>
                <button
                  type="button"
                  data-testid="workout-add-entry-btn"
                  onClick={() => setEntries((prev) => [...prev, makeDraft()])}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-[8px] border border-sf-border-strong bg-sf-elevated px-2.5 text-xs font-semibold text-sf-text"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Adicionar</span>
                </button>
              </div>

              {entries.map((entry, idx) => (
                <div
                  key={entry.id}
                  className="space-y-2.5 rounded-[12px] border border-sf-border bg-sf-void/60 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      list="known-exercises-list"
                      data-testid={`workout-entry-name-${idx}`}
                      value={entry.exerciseName}
                      onChange={(e) => updateEntry(entry.id, { exerciseName: e.target.value })}
                      placeholder="Ex.: Supino Reto ou Flexão de Braço"
                      className="min-h-[44px] min-w-0 flex-1 rounded-[10px] border border-sf-border bg-sf-surface px-3 text-sm text-sf-text placeholder:text-sf-text-muted focus:border-sf-forca focus:outline-none"
                    />
                    {entries.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Remover exercício ${idx + 1}`}
                        onClick={() =>
                          setEntries((prev) => prev.filter((item) => item.id !== entry.id))
                        }
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] text-sf-text-secondary hover:bg-sf-forca/15 hover:text-sf-forca"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {/* Mode selector */}
                  <div className="grid grid-cols-2 gap-1 rounded-[10px] bg-sf-surface p-1">
                    <button
                      type="button"
                      data-testid={`workout-entry-mode-weight-${idx}`}
                      aria-pressed={entry.mode === 'weight'}
                      onClick={() => updateEntry(entry.id, { mode: 'weight' })}
                      className={`min-h-[40px] rounded-[8px] text-xs font-semibold transition-colors ${
                        entry.mode === 'weight'
                          ? 'bg-sf-forca text-sf-void'
                          : 'text-sf-text-secondary'
                      }`}
                    >
                      Carga (kg)
                    </button>
                    <button
                      type="button"
                      data-testid={`workout-entry-mode-reps-${idx}`}
                      aria-pressed={entry.mode === 'reps'}
                      onClick={() => updateEntry(entry.id, { mode: 'reps', weightKg: '' })}
                      className={`min-h-[40px] rounded-[8px] text-xs font-semibold transition-colors ${
                        entry.mode === 'reps'
                          ? 'bg-sf-forca text-sf-void'
                          : 'text-sf-text-secondary'
                      }`}
                    >
                      Peso corporal (reps)
                    </button>
                  </div>

                  <div className={`grid gap-2 ${entry.mode === 'weight' ? 'grid-cols-3' : 'grid-cols-2'}`}>
                    <label className="block">
                      <span className="mb-1 block text-[10px] font-semibold uppercase text-sf-text-muted">
                        Séries
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        data-testid={`workout-entry-sets-${idx}`}
                        value={entry.sets}
                        onChange={(e) => updateEntry(entry.id, { sets: e.target.value })}
                        className="min-h-[44px] w-full rounded-[10px] border border-sf-border bg-sf-surface px-2.5 font-mono text-sm tabular-nums text-sf-text"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[10px] font-semibold uppercase text-sf-text-muted">
                        Reps
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={1000}
                        data-testid={`workout-entry-reps-${idx}`}
                        value={entry.reps}
                        onChange={(e) => updateEntry(entry.id, { reps: e.target.value })}
                        className="min-h-[44px] w-full rounded-[10px] border border-sf-border bg-sf-surface px-2.5 font-mono text-sm tabular-nums text-sf-text"
                      />
                    </label>
                    {entry.mode === 'weight' && (
                      <label className="block">
                        <span className="mb-1 block text-[10px] font-semibold uppercase text-sf-text-muted">
                          Carga (kg)
                        </span>
                        <input
                          type="number"
                          min={0.5}
                          step="0.5"
                          max={1000}
                          data-testid={`workout-entry-weight-${idx}`}
                          value={entry.weightKg}
                          onChange={(e) => updateEntry(entry.id, { weightKg: e.target.value })}
                          placeholder="80"
                          className="min-h-[44px] w-full rounded-[10px] border border-sf-border bg-sf-surface px-2.5 font-mono text-sm tabular-nums text-sf-text"
                        />
                      </label>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div>
              <label
                htmlFor="workout-notes-input"
                className="mb-1 block text-xs font-semibold uppercase tracking-[0.06em] text-sf-text-secondary"
              >
                Observações (opcional)
              </label>
              <textarea
                id="workout-notes-input"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Sensação, tempo de descanso, etc."
                className="w-full rounded-[12px] border border-sf-border bg-sf-void px-3.5 py-2 text-sm text-sf-text placeholder:text-sf-text-muted focus:border-sf-forca focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-sf-border bg-sf-surface px-3 py-3 sm:px-5">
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
              data-testid="workout-save-btn"
              disabled={saving}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[12px] bg-sf-forca px-4 text-sm font-bold text-sf-void disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {saving
                  ? 'Salvando...'
                  : editingSession
                    ? 'Atualizar treino'
                    : 'Salvar treino'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
