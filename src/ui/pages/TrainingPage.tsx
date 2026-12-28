import { useMemo, useState } from 'react';
import { Check, Dumbbell, Footprints, Minus, Pencil, Plus, Trash2, Trophy } from 'lucide-react';
import {
  buildExerciseEvolutionTable,
  buildRunStatsSummary,
  countSessionsInLastDays,
  formatPace,
  type ExerciseEvolutionRow,
  type WorkoutSessionWithEntries,
} from '../../core';
import { useStatForge } from '../context/StatForgeContext';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { ExercisePRModal } from '../components/ExercisePRModal';
import { IndependentModuleBanner } from '../components/IndependentModuleBanner';
import { RunLogModal } from '../components/RunLogModal';
import { EmptyState } from '../components/StateBlocks';
import { WorkoutSessionModal } from '../components/WorkoutSessionModal';
import { formatDateShortPtBr } from '../utils/date';

export function TrainingPage({ initialMode }: { initialMode: 'workout' | 'run' }) {
  const {
    activeTab,
    setActiveTab,
    effectiveDate,
    runningMinKm,
    updatePreferences,
    workoutSessions,
    exercisePRs,
    createWorkoutSession,
    updateWorkoutSession,
    deleteWorkoutSession,
    upsertExercisePR,
    deleteExercisePR,
    runLogs,
    createRunLog,
    deleteRunLog,
  } = useStatForge();

  const currentMode: 'workout' | 'run' =
    activeTab === 'run' ? 'run' : activeTab === 'workout' ? 'workout' : initialMode;

  const [workoutModalOpen, setWorkoutModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<WorkoutSessionWithEntries | null>(null);
  const [prModalRow, setPrModalRow] = useState<ExerciseEvolutionRow | null>(null);
  const [runModalOpen, setRunModalOpen] = useState(false);
  const [exerciseFilter, setExerciseFilter] = useState<string>('all');
  const [sessionToDelete, setSessionToDelete] = useState<string | null>(null);
  const [runToDelete, setRunToDelete] = useState<string | null>(null);
  const [editingMinKm, setEditingMinKm] = useState(false);
  const [minKmDraft, setMinKmDraft] = useState(String(runningMinKm));

  // Workout computed stats
  const evolutionRows = useMemo(
    () => buildExerciseEvolutionTable(workoutSessions, exercisePRs),
    [workoutSessions, exercisePRs],
  );
  const knownExercises = useMemo(
    () => Array.from(new Set(evolutionRows.map((r) => r.exerciseName))),
    [evolutionRows],
  );
  const filteredEvolution = useMemo(
    () =>
      exerciseFilter === 'all'
        ? evolutionRows
        : evolutionRows.filter((r) => r.exerciseKey === exerciseFilter),
    [evolutionRows, exerciseFilter],
  );
  const sessionsLast30 = useMemo(
    () => countSessionsInLastDays(workoutSessions, effectiveDate, 30),
    [workoutSessions, effectiveDate],
  );
  const featuredRow = filteredEvolution[0] ?? null;

  // Run computed stats
  const runSummary = useMemo(
    () => buildRunStatsSummary(runLogs, effectiveDate),
    [runLogs, effectiveDate],
  );

  const handleSaveMinKm = async () => {
    const val = Number(minKmDraft.replace(',', '.'));
    if (!Number.isFinite(val) || val < 0.1 || val > 200) return;
    await updatePreferences({ runningMinKm: val });
    setEditingMinKm(false);
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-sf-inteligencia">
            Diário Livre • Organização
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-sf-text">
            {currentMode === 'workout' ? 'Academia / Treino' : 'Corrida'}
          </h1>
        </div>

        <button
          type="button"
          data-testid={currentMode === 'workout' ? 'workout-new-btn' : 'run-new-btn'}
          onClick={() => {
            if (currentMode === 'workout') {
              setEditingSession(null);
              setWorkoutModalOpen(true);
            } else {
              setRunModalOpen(true);
            }
          }}
          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] px-4 text-sm font-bold text-sf-void transition-opacity hover:opacity-90 ${
            currentMode === 'workout' ? 'bg-sf-forca' : 'bg-sf-energia'
          }`}
        >
          <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
          <span>{currentMode === 'workout' ? 'Registrar treino' : 'Registrar corrida'}</span>
        </button>
      </header>

      {/* Mobile / Hub Sub-tabs */}
      <div className="grid grid-cols-2 gap-1 rounded-[12px] border border-sf-border bg-sf-void p-1 lg:hidden">
        <button
          type="button"
          data-testid="training-subtab-workout"
          aria-pressed={currentMode === 'workout'}
          onClick={() => setActiveTab('workout')}
          className={`flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] text-sm font-semibold transition-colors ${
            currentMode === 'workout'
              ? 'bg-sf-elevated text-sf-forca'
              : 'text-sf-text-secondary hover:text-sf-text'
          }`}
        >
          <Dumbbell className="h-4 w-4" aria-hidden="true" />
          <span>Academia</span>
        </button>
        <button
          type="button"
          data-testid="training-subtab-run"
          aria-pressed={currentMode === 'run'}
          onClick={() => setActiveTab('run')}
          className={`flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] text-sm font-semibold transition-colors ${
            currentMode === 'run'
              ? 'bg-sf-elevated text-sf-energia'
              : 'text-sf-text-secondary hover:text-sf-text'
          }`}
        >
          <Footprints className="h-4 w-4" aria-hidden="true" />
          <span>Corrida</span>
        </button>
      </div>

      <IndependentModuleBanner moduleName={currentMode === 'workout' ? 'Academia' : 'Corrida'} />

      {currentMode === 'workout' ? (
        <div className="space-y-5">
          {/* KPIs */}
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-[14px] border border-sf-border bg-sf-surface p-3.5">
              <p className="font-mono text-[10px] uppercase text-sf-text-secondary">Sessões / 30d</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-sf-text">
                {String(sessionsLast30).padStart(2, '0')}
              </p>
            </div>
            <div className="rounded-[14px] border border-sf-border bg-sf-surface p-3.5">
              <p className="font-mono text-[10px] uppercase text-sf-text-secondary">Exercícios</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-sf-forca">
                {evolutionRows.length}
              </p>
            </div>
            <div className="rounded-[14px] border border-sf-border bg-sf-surface p-3.5">
              <p className="font-mono text-[10px] uppercase text-sf-text-secondary">PR em foco</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-sf-text">
                {featuredRow
                  ? featuredRow.mode === 'weight'
                    ? `${featuredRow.personalRecord} kg`
                    : `${featuredRow.personalRecord} reps`
                  : '--'}
              </p>
            </div>
            <div className="rounded-[14px] border border-sf-border bg-sf-surface p-3.5">
              <p className="font-mono text-[10px] uppercase text-sf-text-secondary">Variação (Δ)</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-sf-energia">
                {featuredRow && featuredRow.deltaValue !== null
                  ? `${featuredRow.deltaValue >= 0 ? '+' : ''}${featuredRow.deltaValue} ${
                      featuredRow.mode === 'weight' ? 'kg' : 'reps'
                    }`
                  : '--'}
              </p>
            </div>
          </section>

          {/* Filter by exercise */}
          {evolutionRows.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="exercise-filter" className="text-xs font-semibold text-sf-text-secondary">
                Filtrar exercício:
              </label>
              <select
                id="exercise-filter"
                value={exerciseFilter}
                onChange={(e) => setExerciseFilter(e.target.value)}
                className="min-h-[44px] rounded-[10px] border border-sf-border bg-sf-surface px-3 text-xs font-medium text-sf-text"
              >
                <option value="all">Todos os exercícios</option>
                {evolutionRows.map((row) => (
                  <option key={row.key} value={row.exerciseKey}>
                    {row.exerciseName} ({row.mode === 'weight' ? 'kg' : 'reps'})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Evolution Table (Desktop >= md) / Stacked Cards (Mobile) */}
          <section className="space-y-3">
            <h2 className="text-base font-bold text-sf-text">Tabela de Evolução</h2>
            {filteredEvolution.length === 0 ? (
              <EmptyState
                title="Nenhum treino registrado ainda"
                description="Use este diário livre para acompanhar cargas em kg e exercícios com peso corporal (flexões, barra, etc.)."
                actionLabel="Registrar primeiro treino"
                onAction={() => setWorkoutModalOpen(true)}
              />
            ) : (
              <>
                {/* Mobile Cards */}
                <div className="space-y-2.5 md:hidden" data-testid="workout-evolution-cards">
                  {filteredEvolution.map((row) => (
                    <article
                      key={row.key}
                      className="rounded-[14px] border border-sf-border bg-sf-surface p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-sf-text">{row.exerciseName}</h3>
                        <div className="flex items-center gap-1.5">
                          {row.isLatestPR && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-sf-energia/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sf-energia">
                              <Trophy className="h-3 w-3" aria-hidden="true" /> PR
                            </span>
                          )}
                          <span className="rounded bg-sf-elevated px-1.5 py-0.5 font-mono text-[10px] text-sf-text-secondary">
                            {row.mode === 'weight' ? 'Carga kg' : 'Corporal'}
                          </span>
                        </div>
                      </div>
                      <p className="mt-1.5 font-mono text-xs tabular-nums text-sf-text">
                        {row.mode === 'weight'
                          ? `${row.lastSets}×${row.lastReps} @ ${row.lastWeightKg} kg · Vol: ${row.lastVolume} kg`
                          : `${row.lastSets}×${row.lastReps} reps · Total: ${row.lastVolume}`}
                      </p>
                      <div className="mt-1 flex items-center justify-between text-[11px] font-mono tabular-nums text-sf-text-muted">
                        <span>{formatDateShortPtBr(row.lastDate)}</span>
                        <span
                          className={
                            row.deltaValue !== null && row.deltaValue > 0
                              ? 'text-sf-energia'
                              : row.deltaValue !== null && row.deltaValue < 0
                                ? 'text-sf-forca'
                                : 'text-sf-text-muted'
                          }
                        >
                          {row.deltaValue !== null
                            ? `Δ ${row.deltaValue >= 0 ? '+' : ''}${row.deltaValue} ${
                                row.mode === 'weight' ? 'kg' : 'reps'
                              }`
                            : 'Base inicial'}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2 border-t border-sf-border pt-2">
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold tabular-nums text-sf-energia">
                          <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                          PR:{' '}
                          {row.mode === 'weight'
                            ? `${row.personalRecord} kg${row.personalRecordReps ? ` × ${row.personalRecordReps}` : ''}`
                            : `${row.personalRecord} reps`}
                          {row.prSource === 'manual' ? (
                            <span className="rounded border border-[#38BDF8]/40 bg-[#38BDF8]/12 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[#38BDF8]">
                              Manual
                            </span>
                          ) : (
                            <span className="rounded bg-sf-elevated px-1.5 py-0.5 text-[9px] font-semibold uppercase text-sf-text-secondary">
                              Sessão
                            </span>
                          )}
                        </span>
                        <button
                          type="button"
                          data-testid={`exercise-pr-edit-${row.exerciseKey}`}
                          aria-label={`Editar PR de ${row.exerciseName}`}
                          onClick={() => setPrModalRow(row)}
                          className="inline-flex min-h-[44px] items-center gap-1 rounded-[10px] border border-sf-border-strong bg-sf-elevated px-3 text-xs font-semibold text-sf-text"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Editar PR</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden overflow-hidden rounded-[14px] border border-sf-border bg-sf-surface md:block">
                  <table className="w-full text-left text-xs" data-testid="workout-evolution-table">
                    <thead className="border-b border-sf-border bg-sf-void/70 font-mono text-[10px] uppercase tracking-[0.06em] text-sf-text-secondary">
                      <tr>
                        <th className="px-4 py-3">Data</th>
                        <th className="px-4 py-3">Exercício</th>
                        <th className="px-4 py-3">Modo</th>
                        <th className="px-4 py-3">Último</th>
                        <th className="px-4 py-3">PR</th>
                        <th className="px-4 py-3 text-right">Δ Anterior</th>
                        <th className="px-4 py-3 text-right">Ação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sf-border font-mono tabular-nums">
                      {filteredEvolution.map((row) => (
                        <tr key={row.key} className="hover:bg-sf-elevated/40">
                          <td className="px-4 py-3 text-sf-text-secondary">
                            {formatDateShortPtBr(row.lastDate)}
                          </td>
                          <td className="px-4 py-3 font-sans text-sm font-semibold text-sf-text">
                            {row.exerciseName}
                          </td>
                          <td className="px-4 py-3 text-sf-text-secondary">
                            {row.mode === 'weight' ? 'Carga kg' : 'Corporal'}
                          </td>
                          <td className="px-4 py-3 text-sf-text">
                            {row.mode === 'weight'
                              ? `${row.lastSets}×${row.lastReps} @ ${row.lastWeightKg} kg`
                              : `${row.lastSets}×${row.lastReps} reps`}
                          </td>
                          <td className="px-4 py-3 text-sf-energia">
                            {row.mode === 'weight'
                              ? `${row.personalRecord} kg${row.personalRecordReps ? ` × ${row.personalRecordReps}` : ''}`
                              : `${row.personalRecord} reps`}
                            {row.prSource === 'manual' ? (
                              <span className="ml-1.5 rounded border border-[#38BDF8]/40 bg-[#38BDF8]/12 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[#38BDF8]">
                                Manual
                              </span>
                            ) : (
                              <span className="ml-1.5 rounded bg-sf-elevated px-1.5 py-0.5 text-[9px] font-semibold uppercase text-sf-text-secondary">
                                Sessão{row.isLatestPR ? ' ★' : ''}
                              </span>
                            )}
                          </td>
                          <td
                            className={`px-4 py-3 text-right font-semibold ${
                              row.deltaValue !== null && row.deltaValue > 0
                                ? 'text-sf-energia'
                                : row.deltaValue !== null && row.deltaValue < 0
                                  ? 'text-sf-forca'
                                  : 'text-sf-text-muted'
                            }`}
                          >
                            {row.deltaValue !== null
                              ? `${row.deltaValue >= 0 ? '+' : ''}${row.deltaValue} ${
                                  row.mode === 'weight' ? 'kg' : 'reps'
                                }`
                              : '--'}
                          </td>
                          <td className="px-4 py-2 text-right">
                            <button
                              type="button"
                              data-testid={`exercise-pr-edit-table-${row.exerciseKey}`}
                              aria-label={`Editar PR de ${row.exerciseName}`}
                              onClick={() => setPrModalRow(row)}
                              className="inline-flex min-h-[38px] items-center gap-1 rounded-[8px] border border-sf-border-strong bg-sf-elevated px-2.5 text-[11px] font-semibold text-sf-text hover:border-sf-energia hover:text-sf-energia"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>PR</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>

          {/* Session History */}
          {workoutSessions.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-base font-bold text-sf-text">Sessões Recentes</h2>
              <div className="space-y-2.5">
                {workoutSessions.map((session) => (
                  <article
                    key={session.id}
                    data-testid={`workout-session-${session.id}`}
                    className="rounded-[14px] border border-sf-border bg-sf-surface p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-sf-text">{session.title}</h3>
                        <p className="font-mono text-[11px] text-sf-text-muted">
                          {formatDateShortPtBr(session.sessionDate)} • {session.entries.length}{' '}
                          exercício(s)
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          data-testid={`workout-session-edit-${session.id}`}
                          aria-label={`Editar sessão ${session.title}`}
                          onClick={() => {
                            setEditingSession(session);
                            setWorkoutModalOpen(true);
                          }}
                          className="flex h-11 w-11 items-center justify-center rounded-[10px] text-sf-text-secondary hover:bg-sf-elevated hover:text-sf-text"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Excluir sessão ${session.title}`}
                          onClick={() => setSessionToDelete(session.id)}
                          className="flex h-11 w-11 items-center justify-center rounded-[10px] text-sf-text-secondary hover:bg-sf-forca/15 hover:text-sf-forca"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <ul className="mt-2 space-y-1 text-xs font-mono tabular-nums text-sf-text-secondary">
                      {session.entries.map((e) => (
                        <li key={e.id} className="flex justify-between gap-2">
                          <span className="truncate font-sans text-sf-text">{e.exerciseName}</span>
                          <span className="shrink-0">
                            {e.mode === 'weight'
                              ? `${e.sets}×${e.reps} @ ${e.weightKg} kg`
                              : `${e.sets}×${e.reps} reps`}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Personal Min Target Card */}
          <section className="rounded-[14px] border border-sf-energia/35 bg-sf-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-sf-energia">
                  Meta mínima pessoal (parâmetro livre)
                </p>
                {!editingMinKm ? (
                  <p
                    data-testid="run-min-target-value"
                    className="mt-0.5 font-mono text-xl font-bold tabular-nums text-sf-text"
                  >
                    {runningMinKm.toFixed(1).replace('.', ',')} km
                  </p>
                ) : (
                  <div className="mt-1.5 flex items-center gap-2">
                    <input
                      type="number"
                      min={0.1}
                      step="0.1"
                      max={200}
                      data-testid="run-min-target-input"
                      value={minKmDraft}
                      onChange={(e) => setMinKmDraft(e.target.value)}
                      className="min-h-[44px] w-24 rounded-[10px] border border-sf-border bg-sf-void px-3 font-mono text-sm tabular-nums text-sf-text"
                    />
                    <button
                      type="button"
                      data-testid="run-min-target-save"
                      onClick={() => void handleSaveMinKm()}
                      className="min-h-[44px] rounded-[10px] bg-sf-energia px-3 text-xs font-bold text-sf-void"
                    >
                      Salvar
                    </button>
                  </div>
                )}
              </div>

              {!editingMinKm ? (
                <button
                  type="button"
                  data-testid="run-min-target-edit"
                  onClick={() => {
                    setMinKmDraft(String(runningMinKm));
                    setEditingMinKm(true);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-sf-border-strong bg-sf-elevated px-3.5 text-xs font-semibold text-sf-text"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Editar meta</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingMinKm(false)}
                  className="min-h-[44px] rounded-[10px] px-3 text-xs font-semibold text-sf-text-secondary"
                >
                  Cancelar
                </button>
              )}
            </div>
          </section>

          {/* KPIs */}
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-[14px] border border-sf-border bg-sf-surface p-3.5">
              <p className="font-mono text-[10px] uppercase text-sf-text-secondary">Km / semana</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-sf-energia">
                {runSummary.weeklyDistanceKm.toFixed(1).replace('.', ',')} km
              </p>
            </div>
            <div className="rounded-[14px] border border-sf-border bg-sf-surface p-3.5">
              <p className="font-mono text-[10px] uppercase text-sf-text-secondary">Km / 30d</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-sf-text">
                {runSummary.monthlyDistanceKm.toFixed(1).replace('.', ',')} km
              </p>
            </div>
            <div className="rounded-[14px] border border-sf-border bg-sf-surface p-3.5">
              <p className="font-mono text-[10px] uppercase text-sf-text-secondary">
                Melhor distância
              </p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-sf-text">
                {runSummary.bestDistanceKm.toFixed(1).replace('.', ',')} km
              </p>
            </div>
            <div className="rounded-[14px] border border-sf-border bg-sf-surface p-3.5">
              <p className="font-mono text-[10px] uppercase text-sf-text-secondary">Melhor pace</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-sf-inteligencia">
                {formatPace(runSummary.bestPaceSecPerKm)}
              </p>
            </div>
          </section>

          {/* Run Evolution Table / Cards */}
          <section className="space-y-3">
            <h2 className="text-base font-bold text-sf-text">Evolução de Corridas</h2>
            {runSummary.rows.length === 0 ? (
              <EmptyState
                title="Nenhuma corrida registrada ainda"
                description="Defina sua meta mínima em km e acompanhe distância, pace e evolução."
                actionLabel="Registrar primeira corrida"
                onAction={() => setRunModalOpen(true)}
              />
            ) : (
              <>
                <div className="space-y-2.5 md:hidden" data-testid="run-evolution-cards">
                  {runSummary.rows.map(({ log, deltaDistanceKm }) => (
                    <article
                      key={log.id}
                      className="rounded-[14px] border border-sf-border bg-sf-surface p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-base font-bold tabular-nums text-sf-text">
                            {log.distanceKm.toFixed(1).replace('.', ',')} km ·{' '}
                            {formatPace(log.paceSecPerKm)}
                          </p>
                          <p className="font-mono text-[11px] text-sf-text-muted">
                            {formatDateShortPtBr(log.runDate)} · {log.durationMinutes} min
                            {deltaDistanceKm !== null
                              ? ` · Δ ${deltaDistanceKm >= 0 ? '+' : ''}${deltaDistanceKm.toFixed(1)} km`
                              : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          aria-label="Excluir corrida"
                          onClick={() => setRunToDelete(log.id)}
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] text-sf-text-secondary hover:bg-sf-forca/15 hover:text-sf-forca"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                      <span
                        className={`mt-2 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                          log.metMinTarget
                            ? 'border-sf-energia/45 bg-sf-energia/12 text-sf-energia'
                            : 'border-slate-500/40 bg-slate-500/12 text-slate-300'
                        }`}
                      >
                        {log.metMinTarget ? (
                          <Check className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <Minus className="h-3 w-3" aria-hidden="true" />
                        )}
                        {log.metMinTarget
                          ? `Meta mínima (${log.minTargetKmSnapshot} km) batida`
                          : `Abaixo da meta (${log.minTargetKmSnapshot} km)`}
                      </span>
                    </article>
                  ))}
                </div>

                <div className="hidden overflow-hidden rounded-[14px] border border-sf-border bg-sf-surface md:block">
                  <table className="w-full text-left text-xs" data-testid="run-evolution-table">
                    <thead className="border-b border-sf-border bg-sf-void/70 font-mono text-[10px] uppercase tracking-[0.06em] text-sf-text-secondary">
                      <tr>
                        <th className="px-4 py-3">Data</th>
                        <th className="px-4 py-3">Distância</th>
                        <th className="px-4 py-3">Duração</th>
                        <th className="px-4 py-3">Pace</th>
                        <th className="px-4 py-3">Meta Mínima</th>
                        <th className="px-4 py-3">Δ Distância</th>
                        <th className="px-4 py-3 text-right">Ação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sf-border font-mono tabular-nums">
                      {runSummary.rows.map(({ log, deltaDistanceKm }) => (
                        <tr key={log.id} className="hover:bg-sf-elevated/40">
                          <td className="px-4 py-3 text-sf-text-secondary">
                            {formatDateShortPtBr(log.runDate)}
                          </td>
                          <td className="px-4 py-3 font-bold text-sf-text">
                            {log.distanceKm.toFixed(1).replace('.', ',')} km
                          </td>
                          <td className="px-4 py-3 text-sf-text-secondary">
                            {log.durationMinutes} min
                          </td>
                          <td className="px-4 py-3 text-sf-inteligencia">
                            {formatPace(log.paceSecPerKm)}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                log.metMinTarget
                                  ? 'border-sf-energia/45 bg-sf-energia/12 text-sf-energia'
                                  : 'border-slate-500/40 bg-slate-500/12 text-slate-300'
                              }`}
                            >
                              {log.metMinTarget ? '✓ Batida' : '– Abaixo'} ({log.minTargetKmSnapshot} km)
                            </span>
                          </td>
                          <td
                            className={`px-4 py-3 ${
                              deltaDistanceKm !== null && deltaDistanceKm > 0
                                ? 'text-sf-energia'
                                : deltaDistanceKm !== null && deltaDistanceKm < 0
                                  ? 'text-sf-forca'
                                  : 'text-sf-text-muted'
                            }`}
                          >
                            {deltaDistanceKm !== null
                              ? `${deltaDistanceKm >= 0 ? '+' : ''}${deltaDistanceKm.toFixed(1)} km`
                              : '--'}
                          </td>
                          <td className="px-4 py-2 text-right">
                            <button
                              type="button"
                              aria-label="Excluir corrida"
                              onClick={() => setRunToDelete(log.id)}
                              className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] text-sf-text-secondary hover:bg-sf-forca/15 hover:text-sf-forca"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        </div>
      )}

      <WorkoutSessionModal
        open={workoutModalOpen}
        defaultDate={effectiveDate}
        editingSession={editingSession}
        knownExercises={knownExercises}
        onClose={() => {
          setWorkoutModalOpen(false);
          setEditingSession(null);
        }}
        onSave={async (payload) => {
          if (editingSession) {
            await updateWorkoutSession(editingSession.id, payload);
          } else {
            await createWorkoutSession(payload);
          }
        }}
      />

      <ExercisePRModal
        open={Boolean(prModalRow)}
        row={prModalRow}
        defaultDate={effectiveDate}
        onClose={() => setPrModalRow(null)}
        onSave={async (input) => {
          await upsertExercisePR(input);
        }}
        onDeleteManualPR={async (exerciseKey, mode) => {
          await deleteExercisePR(exerciseKey, mode);
        }}
      />

      <RunLogModal
        open={runModalOpen}
        defaultDate={effectiveDate}
        minTargetKm={runningMinKm}
        onClose={() => setRunModalOpen(false)}
        onSave={async (payload) => {
          await createRunLog(payload);
        }}
      />

      <ConfirmDeleteModal
        open={Boolean(sessionToDelete)}
        title="Excluir treino?"
        description="Esta sessão e seus exercícios serão removidos do diário de Academia."
        onCancel={() => setSessionToDelete(null)}
        onConfirm={() => {
          if (sessionToDelete) void deleteWorkoutSession(sessionToDelete);
          setSessionToDelete(null);
        }}
      />

      <ConfirmDeleteModal
        open={Boolean(runToDelete)}
        title="Excluir corrida?"
        description="Este registro será removido do diário de Corrida."
        onCancel={() => setRunToDelete(null)}
        onConfirm={() => {
          if (runToDelete) void deleteRunLog(runToDelete);
          setRunToDelete(null);
        }}
      />
    </div>
  );
}
