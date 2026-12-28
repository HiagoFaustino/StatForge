import { Check, Loader2, Pencil, Trash2 } from 'lucide-react';
import {
  applyDisciplineBonus,
  type Attribute,
  type Goal,
  type GoalCompletion,
} from '../../core';
import { getAttributeTheme } from '../utils/attributes';
import { formatScheduledDaysSummary } from '../utils/date';

interface GoalItemProps {
  goal: Goal;
  attribute: Attribute | undefined;
  completion: GoalCompletion | undefined;
  bonusPercent: number;
  isScheduledToday: boolean;
  busy?: boolean;
  showActions?: boolean;
  onToggle: (goalId: string) => void;
  onEdit?: (goal: Goal) => void;
  onDelete?: (goal: Goal) => void;
}

export function GoalItem({
  goal,
  attribute,
  completion,
  bonusPercent,
  isScheduledToday,
  busy = false,
  showActions = false,
  onToggle,
  onEdit,
  onDelete,
}: GoalItemProps) {
  const slug = attribute?.slug ?? 'inteligencia';
  const theme = getAttributeTheme(slug);
  const isCompleted = Boolean(completion);
  const appliesBonus = attribute?.kind === 'primary' && bonusPercent > 0;
  const displayXp = isCompleted
    ? completion?.awardedXp ?? goal.xpReward
    : appliesBonus
      ? applyDisciplineBonus(goal.xpReward, bonusPercent)
      : goal.xpReward;

  return (
    <div
      data-testid={`goal-item-${goal.id}`}
      className="flex flex-col gap-2 rounded-[12px] border border-sf-border bg-sf-surface p-2.5 transition-colors duration-150 hover:border-sf-border-strong sm:flex-row sm:items-center sm:justify-between sm:p-3"
    >
      <div className="flex min-w-0 flex-1 items-start gap-2 sm:items-center">
        <button
          type="button"
          data-testid={`goal-toggle-${goal.id}`}
          disabled={busy}
          aria-pressed={isCompleted}
          aria-label={
            isCompleted
              ? `Desmarcar meta ${goal.title}`
              : `Concluir meta ${goal.title}`
          }
          onClick={() => onToggle(goal.id)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] transition-colors hover:bg-sf-elevated disabled:opacity-50"
        >
          {busy ? (
            <Loader2 className="h-5 w-5 animate-spin text-sf-text-secondary" />
          ) : (
            <span
              className="flex h-[26px] w-[26px] items-center justify-center rounded-[8px] border-2 transition-colors"
              style={{
                borderColor: theme.color,
                backgroundColor: isCompleted ? theme.color : 'transparent',
                color: '#07090F',
              }}
            >
              {isCompleted && <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />}
            </span>
          )}
        </button>

        <div className="min-w-0 flex-1 pt-0.5 sm:pt-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <p
              className={`break-words text-[15px] font-medium leading-snug ${
                isCompleted ? 'text-sf-text-secondary line-through opacity-75' : 'text-sf-text'
              }`}
            >
              {goal.title}
            </p>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
            <span
              className="rounded-[6px] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em]"
              style={{
                backgroundColor: theme.softBg,
                color: theme.textColor,
              }}
            >
              {attribute?.name ?? 'Atributo'}
            </span>
            <span className="text-sf-text-muted">
              {formatScheduledDaysSummary(goal.scheduledDays)}
            </span>
            {!isScheduledToday && (
              <span className="rounded-[6px] border border-sf-border-strong px-1.5 py-0.5 text-[10px] font-medium text-sf-text-secondary">
                Não agendada hoje
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pl-[52px] sm:justify-end sm:pl-0">
        <div className="flex flex-col sm:items-end">
          <span
            className="font-mono text-sm font-bold tabular-nums"
            style={{ color: theme.textColor }}
          >
            +{displayXp} XP
          </span>
          {(appliesBonus || (isCompleted && (completion?.bonusPercentApplied ?? 0) > 0)) && (
            <span className="font-mono text-[10px] tabular-nums text-sf-disciplina-gold">
              base {isCompleted ? completion?.baseXp : goal.xpReward} (+
              {isCompleted ? completion?.bonusPercentApplied : bonusPercent}%)
            </span>
          )}
        </div>

        {showActions && (onEdit || onDelete) && (
          <div className="flex items-center gap-1">
            {onEdit && (
              <button
                type="button"
                data-testid={`goal-edit-${goal.id}`}
                aria-label={`Editar meta ${goal.title}`}
                onClick={() => onEdit(goal)}
                className="flex h-11 w-11 items-center justify-center rounded-[10px] text-sf-text-secondary transition-colors hover:bg-sf-elevated hover:text-sf-text"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                data-testid={`goal-delete-${goal.id}`}
                aria-label={`Excluir meta ${goal.title}`}
                onClick={() => onDelete(goal)}
                className="flex h-11 w-11 items-center justify-center rounded-[10px] text-sf-text-secondary transition-colors hover:bg-sf-forca/15 hover:text-sf-forca"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
