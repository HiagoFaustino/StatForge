import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { Goal } from '../../core';
import { useStatForge } from '../context/StatForgeContext';
import { GoalItem } from '../components/GoalItem';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { EmptyState, ErrorBanner } from '../components/StateBlocks';
import { getAttributeTheme } from '../utils/attributes';

export function GoalsPage({
  onOpenNewGoal,
  onEditGoal,
}: {
  onOpenNewGoal: () => void;
  onEditGoal: (goal: Goal) => void;
}) {
  const {
    attributes,
    primaryAttributes,
    goals,
    todayGoals,
    completionsToday,
    disciplineState,
    dataError,
    refreshAll,
    toggleGoal,
    deleteGoal,
  } = useStatForge();

  const [scope, setScope] = useState<'today' | 'all'>('today');
  const [attrFilter, setAttrFilter] = useState<string>('all');
  const [busyGoalId, setBusyGoalId] = useState<string | null>(null);
  const [goalToDelete, setGoalToDelete] = useState<Goal | null>(null);
  const [deleting, setDeleting] = useState(false);

  const attrMap = new Map(attributes.map((a) => [a.id, a]));
  const todayIds = new Set(todayGoals.map((g) => g.id));

  const sourceList = scope === 'today' ? todayGoals : goals;
  const filteredGoals =
    attrFilter === 'all'
      ? sourceList
      : sourceList.filter((g) => g.attributeId === attrFilter);

  const handleToggle = async (goalId: string) => {
    setBusyGoalId(goalId);
    try {
      await toggleGoal(goalId);
    } finally {
      setBusyGoalId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!goalToDelete) return;
    setDeleting(true);
    try {
      await deleteGoal(goalToDelete.id);
      setGoalToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-sf-inteligencia">
            Rotina & XP
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-sf-text">Metas Diárias</h1>
        </div>

        <button
          type="button"
          data-testid="goals-new-btn"
          onClick={onOpenNewGoal}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] bg-sf-inteligencia px-4 text-sm font-bold text-sf-void transition-opacity hover:opacity-90"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
          <span>Nova meta</span>
        </button>
      </header>

      {dataError && <ErrorBanner message={dataError} onRetry={() => void refreshAll()} />}

      {/* Scope segmented toggle */}
      <div className="grid grid-cols-2 gap-1 rounded-[12px] border border-sf-border bg-sf-void p-1 sm:max-w-xs">
        <button
          type="button"
          data-testid="goals-filter-today"
          aria-pressed={scope === 'today'}
          onClick={() => setScope('today')}
          className={`min-h-[44px] rounded-[10px] text-sm font-semibold tabular-nums transition-colors ${
            scope === 'today'
              ? 'bg-sf-elevated text-sf-text'
              : 'text-sf-text-secondary hover:text-sf-text'
          }`}
        >
          Hoje ({todayGoals.length})
        </button>
        <button
          type="button"
          data-testid="goals-filter-all"
          aria-pressed={scope === 'all'}
          onClick={() => setScope('all')}
          className={`min-h-[44px] rounded-[10px] text-sm font-semibold tabular-nums transition-colors ${
            scope === 'all'
              ? 'bg-sf-elevated text-sf-text'
              : 'text-sf-text-secondary hover:text-sf-text'
          }`}
        >
          Todas ({goals.length})
        </button>
      </div>

      {/* Attribute filter chips (safe inner horizontal scroll) */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          aria-pressed={attrFilter === 'all'}
          onClick={() => setAttrFilter('all')}
          className={`min-h-[40px] shrink-0 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
            attrFilter === 'all'
              ? 'border-sf-inteligencia bg-sf-inteligencia/15 text-sf-inteligencia'
              : 'border-sf-border bg-sf-surface text-sf-text-secondary hover:text-sf-text'
          }`}
        >
          Todos
        </button>
        {primaryAttributes.map((attr) => {
          const theme = getAttributeTheme(attr.slug);
          const active = attrFilter === attr.id;
          return (
            <button
              key={attr.id}
              type="button"
              aria-pressed={active}
              onClick={() => setAttrFilter(attr.id)}
              className="min-h-[40px] shrink-0 rounded-full border px-3.5 text-xs font-semibold transition-colors"
              style={{
                borderColor: active ? theme.color : 'var(--sf-border-subtle)',
                backgroundColor: active ? theme.softBg : 'var(--sf-bg-surface)',
                color: active ? theme.textColor : 'var(--sf-text-secondary)',
              }}
            >
              {attr.name}
            </button>
          );
        })}
      </div>

      {/* Goals list */}
      {filteredGoals.length === 0 ? (
        <EmptyState
          title={scope === 'today' ? 'Nenhuma meta agendada para hoje' : 'Nenhuma meta encontrada'}
          description={
            scope === 'today'
              ? 'Quando não há metas agendadas hoje, o dia conta como descanso neutro e sua streak fica protegida.'
              : 'Crie uma meta diária e escolha os dias da semana e o atributo alvo.'
          }
          actionLabel="Nova meta"
          onAction={onOpenNewGoal}
        />
      ) : (
        <div className="space-y-2.5">
          {filteredGoals.map((goal) => (
            <GoalItem
              key={goal.id}
              goal={goal}
              attribute={attrMap.get(goal.attributeId)}
              completion={completionsToday.find((c) => c.goalId === goal.id)}
              bonusPercent={disciplineState?.bonusPercent ?? 0}
              isScheduledToday={todayIds.has(goal.id)}
              busy={busyGoalId === goal.id}
              showActions
              onToggle={handleToggle}
              onEdit={onEditGoal}
              onDelete={setGoalToDelete}
            />
          ))}
        </div>
      )}

      <ConfirmDeleteModal
        open={Boolean(goalToDelete)}
        title="Excluir meta?"
        description={
          goalToDelete
            ? `A meta "${goalToDelete.title}" e os check-ins vinculados serão removidos permanentemente.`
            : ''
        }
        busy={deleting}
        onCancel={() => setGoalToDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
