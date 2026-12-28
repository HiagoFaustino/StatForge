import { useEffect, useState } from 'react';
import { Loader2, SlidersHorizontal, Trash2, X } from 'lucide-react';
import {
  addDays,
  applyDisciplineBonus,
  calculateLevelProgress,
  clampGoalXpReward,
  getDayOfWeekFromDateKey,
  GOAL_DIFFICULTY_PRESETS,
  GOAL_XP_MAX,
  GOAL_XP_MIN,
  type Attribute,
  type DateKey,
  type DayOfWeek,
  type Goal,
} from '../../core';
import { getAttributeTheme } from '../utils/attributes';
import { WeekdaySelector } from './WeekdaySelector';

interface GoalFormModalProps {
  open: boolean;
  editingGoal: Goal | null;
  primaryAttributes: Attribute[];
  bonusPercent: number;
  effectiveDate: DateKey;
  onClose: () => void;
  onSave: (payload: {
    attributeId: string;
    title: string;
    description: string | null;
    xpReward: number;
    scheduledDays: DayOfWeek[];
    startDate?: DateKey;
  }) => Promise<void>;
  onDelete?: (goalId: string) => Promise<void>;
}

export function GoalFormModal({
  open,
  editingGoal,
  primaryAttributes,
  bonusPercent,
  effectiveDate,
  onClose,
  onSave,
  onDelete,
}: GoalFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [attributeId, setAttributeId] = useState('');
  const [xpReward, setXpReward] = useState('25');
  const [showCustomXp, setShowCustomXp] = useState(false);
  const [scheduledDays, setScheduledDays] = useState<DayOfWeek[]>([1, 2, 3, 4, 5]);
  const [startMode, setStartMode] = useState<'today' | 'tomorrow'>('today');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errors, setErrors] = useState<{
    title?: string;
    xp?: string;
    days?: string;
    general?: string;
  }>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setConfirmDelete(false);
    setStartMode('today');
    if (editingGoal) {
      const clamped = clampGoalXpReward(editingGoal.xpReward);
      setTitle(editingGoal.title);
      setDescription(editingGoal.description ?? '');
      setAttributeId(editingGoal.attributeId);
      setXpReward(String(clamped));
      setShowCustomXp(!GOAL_DIFFICULTY_PRESETS.some((p) => p.xp === clamped));
      setScheduledDays([...editingGoal.scheduledDays]);
    } else {
      setTitle('');
      setDescription('');
      setAttributeId(primaryAttributes[0]?.id ?? '');
      setXpReward('25');
      setShowCustomXp(false);
      setScheduledDays([1, 2, 3, 4, 5]);
    }
  }, [open, editingGoal, primaryAttributes]);

  if (!open) return null;

  const todayWeekday = getDayOfWeekFromDateKey(effectiveDate);
  const includesToday = scheduledDays.includes(todayWeekday);
  const editingUnscheduledToday =
    Boolean(editingGoal) &&
    editingGoal!.scheduledDays.includes(todayWeekday) &&
    !includesToday;

  const selectedAttr = primaryAttributes.find((a) => a.id === attributeId);
  const selectedTheme = getAttributeTheme(selectedAttr?.slug ?? 'inteligencia');
  const parsedXp = Number(xpReward);
  const validXp =
    Number.isInteger(parsedXp) && parsedXp >= GOAL_XP_MIN && parsedXp <= GOAL_XP_MAX;
  const previewXp = validXp ? applyDisciplineBonus(parsedXp, bonusPercent) : 0;
  const attrProgress = selectedAttr ? calculateLevelProgress(selectedAttr.totalXp) : null;
  const barPercentPreview =
    validXp && attrProgress
      ? Math.min(100, Math.round((previewXp / attrProgress.xpRequiredForNextLevel) * 100))
      : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: typeof errors = {};
    if (title.trim().length < 2 || title.trim().length > 100) {
      nextErrors.title = 'Informe um título entre 2 e 100 caracteres.';
    }
    if (!validXp) {
      nextErrors.xp = `XP base deve ser um número inteiro entre ${GOAL_XP_MIN} e ${GOAL_XP_MAX}.`;
    }
    if (scheduledDays.length === 0) {
      nextErrors.days = 'Selecione pelo menos um dia da semana.';
    }
    if (!attributeId) {
      nextErrors.general = 'Selecione um atributo alvo.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      const startDate =
        !editingGoal && includesToday && startMode === 'tomorrow'
          ? addDays(effectiveDate, 1)
          : !editingGoal
            ? effectiveDate
            : undefined;
      await onSave({
        attributeId,
        title: title.trim(),
        description: description.trim() || null,
        xpReward: parsedXp,
        scheduledDays,
        startDate,
      });
      onClose();
    } catch (err) {
      setErrors({
        general: err instanceof Error ? err.message : 'Erro ao salvar meta.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingGoal || !onDelete) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setSaving(true);
    try {
      await onDelete(editingGoal.id);
      onClose();
    } catch (err) {
      setErrors({
        general: err instanceof Error ? err.message : 'Erro ao excluir meta.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-sf-void/75 backdrop-blur-sm md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="goal-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-[20px] border border-sf-border-strong bg-sf-surface shadow-sf-card md:max-w-[520px] md:rounded-[16px]">
        <div className="flex justify-center pt-2.5 md:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-sf-border-strong" />
        </div>

        <div className="flex items-center justify-between border-b border-sf-border px-4 py-3 sm:px-5">
          <h2 id="goal-modal-title" className="text-base font-bold text-sf-text">
            {editingGoal ? 'Editar Meta' : 'Nova Meta Diária'}
          </h2>
          <button
            type="button"
            aria-label="Fechar modal"
            onClick={onClose}
            disabled={saving}
            className="flex h-11 w-11 items-center justify-center rounded-[10px] text-sf-text-secondary hover:bg-sf-elevated hover:text-sf-text"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-y-auto">
          <div className="space-y-4 px-3 py-4 sm:px-5">
            {errors.general && (
              <div
                role="alert"
                className="rounded-[10px] border border-sf-forca/50 bg-sf-forca/10 px-3 py-2 text-xs font-medium text-sf-forca"
              >
                {errors.general}
              </div>
            )}

            <div>
              <label
                htmlFor="goal-title-input"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-sf-text-secondary"
              >
                Título da meta
              </label>
              <input
                id="goal-title-input"
                data-testid="goal-title-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Estudar TypeScript 40 min"
                aria-invalid={Boolean(errors.title)}
                className="min-h-[44px] w-full rounded-[12px] border border-sf-border bg-sf-void px-3.5 text-sm text-sf-text placeholder:text-sf-text-muted focus:border-sf-inteligencia focus:outline-none"
              />
              {errors.title && (
                <p role="alert" className="mt-1 text-xs font-medium text-sf-forca">
                  {errors.title}
                </p>
              )}
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-sf-text-secondary">
                Atributo alvo (recebe bônus da Disciplina)
              </span>
              <div className="grid grid-cols-3 gap-2">
                {primaryAttributes.map((attr) => {
                  const theme = getAttributeTheme(attr.slug);
                  const Icon = theme.icon;
                  const active = attr.id === attributeId;
                  return (
                    <button
                      key={attr.id}
                      type="button"
                      data-testid={`goal-attr-${attr.slug}`}
                      aria-pressed={active}
                      onClick={() => setAttributeId(attr.id)}
                      className="flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-[12px] border px-2 py-2 text-xs font-semibold transition-colors"
                      style={{
                        borderColor: active ? theme.color : 'var(--sf-border-subtle)',
                        backgroundColor: active ? theme.softBg : 'var(--sf-bg-void)',
                        color: active ? theme.textColor : 'var(--sf-text-secondary)',
                      }}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      <span className="truncate">{attr.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Difficulty Cards + Optional Custom XP (5-100) */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-[0.06em] text-sf-text-secondary">
                  Dificuldade & XP ({GOAL_XP_MIN}–{GOAL_XP_MAX})
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {GOAL_DIFFICULTY_PRESETS.map((preset) => {
                  const active = !showCustomXp && parsedXp === preset.xp;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      data-testid={`goal-difficulty-${preset.id}`}
                      aria-pressed={active}
                      onClick={() => {
                        setXpReward(String(preset.xp));
                        setShowCustomXp(false);
                        setErrors((prev) => ({ ...prev, xp: undefined }));
                      }}
                      className="flex min-h-[58px] flex-col items-start justify-center rounded-[12px] border px-3 py-2 text-left transition-colors"
                      style={{
                        borderColor: active ? selectedTheme.color : 'var(--sf-border-subtle)',
                        backgroundColor: active ? selectedTheme.softBg : 'var(--sf-bg-void)',
                      }}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span
                          className="text-sm font-bold"
                          style={{ color: active ? selectedTheme.textColor : 'var(--sf-text-primary)' }}
                        >
                          {preset.label}
                        </span>
                        <span
                          className="font-mono text-xs font-bold tabular-nums"
                          style={{ color: active ? selectedTheme.textColor : 'var(--sf-text-secondary)' }}
                        >
                          {preset.xp} XP
                        </span>
                      </div>
                      <span className="mt-0.5 text-[11px] text-sf-text-muted">{preset.hint}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                data-testid="goal-custom-xp-toggle"
                aria-expanded={showCustomXp}
                onClick={() => setShowCustomXp((prev) => !prev)}
                className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] px-2.5 text-xs font-semibold text-sf-inteligencia hover:bg-sf-inteligencia/10"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {showCustomXp
                    ? 'Ocultar valor personalizado'
                    : `Valor personalizado (${GOAL_XP_MIN}–${GOAL_XP_MAX})`}
                </span>
              </button>

              {showCustomXp && (
                <div className="mt-1 flex items-center gap-2.5">
                  <label htmlFor="goal-xp-input" className="text-xs text-sf-text-secondary">
                    XP base:
                  </label>
                  <input
                    id="goal-xp-input"
                    data-testid="goal-xp-input"
                    type="number"
                    min={GOAL_XP_MIN}
                    max={GOAL_XP_MAX}
                    step={1}
                    value={xpReward}
                    onChange={(e) => setXpReward(e.target.value)}
                    aria-invalid={Boolean(errors.xp)}
                    className="min-h-[44px] w-28 rounded-[12px] border border-sf-border bg-sf-void px-3 font-mono text-sm font-bold tabular-nums text-sf-text focus:border-sf-inteligencia focus:outline-none"
                  />
                  <span className="font-mono text-[11px] text-sf-text-muted">
                    ({GOAL_XP_MIN}–{GOAL_XP_MAX})
                  </span>
                </div>
              )}

              {/* Contextual XP + % of current attribute bar preview */}
              {validXp && selectedAttr && (
                <div
                  data-testid="goal-xp-bar-preview"
                  className="mt-2 rounded-[10px] border border-sf-border bg-sf-void/65 px-3 py-2 font-mono text-xs tabular-nums"
                >
                  <span className="font-bold" style={{ color: selectedTheme.textColor }}>
                    +{previewXp} XP
                  </span>
                  {bonusPercent > 0 && (
                    <span className="text-sf-disciplina-gold">
                      {' '}
                      (base {parsedXp} +{bonusPercent}% Disc.)
                    </span>
                  )}
                  <span className="text-sf-text-secondary">
                    {' '}
                    · ≈ {barPercentPreview}% da barra atual de {selectedAttr.name}
                  </span>
                </div>
              )}

              {errors.xp && (
                <p role="alert" className="mt-1 text-xs font-medium text-sf-forca">
                  {errors.xp}
                </p>
              )}
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-sf-text-secondary">
                Dias da semana
              </span>
              <WeekdaySelector
                value={scheduledDays}
                onChange={setScheduledDays}
                accentColor={selectedTheme.color}
                error={errors.days}
              />
            </div>

            {!editingGoal && includesToday && (
              <div className="rounded-[12px] border border-sf-border bg-sf-void/60 p-3">
                <p className="mb-2 text-xs font-semibold text-sf-text">Quando começar a valer?</p>
                <div className="grid grid-cols-2 gap-1.5 rounded-[10px] bg-sf-surface p-1">
                  <button
                    type="button"
                    data-testid="goal-start-today"
                    aria-pressed={startMode === 'today'}
                    onClick={() => setStartMode('today')}
                    className={`min-h-[44px] rounded-[8px] text-xs font-semibold transition-colors ${
                      startMode === 'today'
                        ? 'bg-sf-inteligencia text-sf-void'
                        : 'text-sf-text-secondary hover:text-sf-text'
                    }`}
                  >
                    Começar hoje
                  </button>
                  <button
                    type="button"
                    data-testid="goal-start-tomorrow"
                    aria-pressed={startMode === 'tomorrow'}
                    onClick={() => setStartMode('tomorrow')}
                    className={`min-h-[44px] rounded-[8px] text-xs font-semibold transition-colors ${
                      startMode === 'tomorrow'
                        ? 'bg-sf-inteligencia text-sf-void'
                        : 'text-sf-text-secondary hover:text-sf-text'
                    }`}
                  >
                    Começar amanhã
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] text-sf-text-muted">
                  Criando tarde? Comece amanhã para evitar queda de -30% hoje.
                </p>
              </div>
            )}

            {editingUnscheduledToday && (
              <p className="rounded-[10px] border border-sf-disciplina-gold/40 bg-sf-disciplina-gold/10 px-3 py-2 text-[11px] text-sf-disciplina-gold">
                Ao desmarcar o dia de hoje, esta meta deixa de contar na avaliação de hoje.
              </p>
            )}

            <div>
              <label
                htmlFor="goal-desc-input"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-sf-text-secondary"
              >
                Observação (opcional)
              </label>
              <textarea
                id="goal-desc-input"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detalhes curtos ou meta mínima do dia..."
                className="w-full rounded-[12px] border border-sf-border bg-sf-void px-3.5 py-2.5 text-sm text-sf-text placeholder:text-sf-text-muted focus:border-sf-inteligencia focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sf-border bg-sf-surface px-3 py-3 sm:px-5">
            {editingGoal && onDelete ? (
              <button
                type="button"
                disabled={saving}
                onClick={handleDelete}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border px-3 text-xs font-semibold transition-colors ${
                  confirmDelete
                    ? 'border-sf-forca bg-sf-forca text-sf-void'
                    : 'border-sf-forca/40 bg-sf-forca/10 text-sf-forca hover:bg-sf-forca/20'
                }`}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>{confirmDelete ? 'Confirmar exclusão' : 'Excluir'}</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="min-h-[44px] rounded-[12px] border border-sf-border-strong bg-sf-elevated px-4 text-sm font-semibold text-sf-text transition-colors hover:bg-sf-border"
              >
                Cancelar
              </button>
              <button
                type="submit"
                data-testid="goal-save-btn"
                disabled={saving}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[12px] bg-sf-inteligencia px-4 text-sm font-bold text-sf-void transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{saving ? 'Salvando...' : 'Salvar meta'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
