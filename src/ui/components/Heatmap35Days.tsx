import { useMemo, useState } from 'react';
import { Check, Minus, Shield, X } from 'lucide-react';
import { addDays, type Attribute, type DailyEvaluation, type DateKey } from '../../core';
import { formatDateFullPtBr, formatDateShortPtBr } from '../utils/date';

interface Heatmap35DaysProps {
  evaluations: DailyEvaluation[];
  primaryAttributes: Attribute[];
  effectiveDate: DateKey;
  todayScheduledCount: number;
  todayCompletedCount: number;
}

export function Heatmap35Days({
  evaluations,
  primaryAttributes,
  effectiveDate,
  todayScheduledCount,
  todayCompletedCount,
}: Heatmap35DaysProps) {
  const [filterSlug, setFilterSlug] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<DateKey>(effectiveDate);

  const evalByDate = useMemo(() => {
    const map = new Map<DateKey, DailyEvaluation>();
    for (const ev of evaluations) {
      map.set(ev.evaluationDate, ev);
    }
    return map;
  }, [evaluations]);

  // 35 consecutive days ending on effectiveDate (oldest top-left, today bottom-right)
  const days = useMemo(() => {
    const result: DateKey[] = [];
    for (let i = 34; i >= 0; i -= 1) {
      result.push(addDays(effectiveDate, -i));
    }
    return result;
  }, [effectiveDate]);

  const getCellInfo = (dateKey: DateKey) => {
    if (dateKey === effectiveDate) {
      return {
        kind: 'today' as const,
        label: `Hoje (${todayCompletedCount}/${todayScheduledCount})`,
        detail:
          todayScheduledCount === 0
            ? 'Nenhuma meta agendada hoje (descanso neutro).'
            : `${todayCompletedCount} de ${todayScheduledCount} metas concluídas hoje.`,
        classes: 'border-sf-disciplina-gold/70 bg-sf-disciplina-gold/15 text-sf-disciplina-gold',
      };
    }

    const ev = evalByDate.get(dateKey);
    if (!ev) {
      return {
        kind: 'empty' as const,
        label: 'Sem registro',
        detail: 'Dia anterior ao início ou ainda sem avaliação.',
        classes: 'border-sf-border bg-sf-void/60 text-sf-text-muted',
      };
    }

    if (filterSlug !== 'all') {
      const pen = ev.attributePenalties.find((p) => p.attributeSlug === filterSlug);
      if (ev.status === 'shielded' && pen) {
        return {
          kind: 'shielded' as const,
          label: 'Escudo',
          detail: `Escudo protegeu ${pen.attributeName} (evitou -30%).`,
          classes: 'border-[#38BDF8]/55 bg-[#38BDF8]/15 text-[#38BDF8]',
        };
      }
      if (pen && pen.deltaXp < 0) {
        return {
          kind: 'failed' as const,
          label: `${pen.deltaXp} XP`,
          detail: `${pen.attributeName}: ${pen.completedCount}/${pen.scheduledCount} metas (${pen.deltaXp} XP${pen.demoted ? ` · caiu p/ NV ${pen.levelAfter}` : ''}).`,
          classes: 'border-sf-forca/55 bg-sf-forca/15 text-sf-forca',
        };
      }
      if (ev.status === 'completed') {
        return {
          kind: 'completed' as const,
          label: 'Cumprido',
          detail: `Dia cumprido (${ev.completedGoalsCount}/${ev.scheduledGoalsCount}).`,
          classes: 'border-sf-energia/50 bg-sf-energia/15 text-sf-energia',
        };
      }
      return {
        kind: 'rest' as const,
        label: 'Sem queda',
        detail: `Sem queda em ${filterSlug} nesta data.`,
        classes: 'border-slate-500/40 bg-slate-500/12 text-slate-300',
      };
    }

    if (ev.status === 'completed') {
      return {
        kind: 'completed' as const,
        label: 'Cumprido',
        detail: `Dia cumprido (${ev.completedGoalsCount}/${ev.scheduledGoalsCount}) • +${ev.disciplineXpDelta} XP Disciplina • Streak ${ev.streakAfter}d.`,
        classes: 'border-sf-energia/50 bg-sf-energia/15 text-sf-energia',
      };
    }
    if (ev.status === 'shielded') {
      return {
        kind: 'shielded' as const,
        label: 'Escudo',
        detail: `Escudo consumido (${ev.completedGoalsCount}/${ev.scheduledGoalsCount}) • Streak mantido em ${ev.streakAfter}d.`,
        classes: 'border-[#38BDF8]/55 bg-[#38BDF8]/15 text-[#38BDF8]',
      };
    }
    if (ev.status === 'failed') {
      const penText = ev.attributePenalties
        .filter((p) => p.deltaXp < 0)
        .map((p) => `${p.attributeName} ${p.deltaXp} XP`)
        .join(', ');
      return {
        kind: 'failed' as const,
        label: 'Falhou',
        detail: `Dia falho (${ev.completedGoalsCount}/${ev.scheduledGoalsCount}) • Disciplina ${ev.disciplineXpDelta} XP${penText ? ` • ${penText}` : ''}.`,
        classes: 'border-sf-forca/55 bg-sf-forca/15 text-sf-forca',
      };
    }
    return {
      kind: 'rest' as const,
      label: 'Descanso neutro',
      detail: `Descanso neutro • Streak mantido em ${ev.streakAfter}d.`,
      classes: 'border-slate-500/40 bg-slate-500/12 text-slate-300',
    };
  };

  const selectedInfo = getCellInfo(selectedDate);

  return (
    <section
      data-testid="heatmap-35-days"
      className="rounded-[16px] border border-sf-border bg-sf-surface p-3 sm:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-sf-text">Heatmap — Últimos 35 dias</h2>
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-medium text-sf-text-secondary">
          <span className="inline-flex items-center gap-1">
            <Check className="h-3 w-3 text-sf-energia" aria-hidden="true" /> Cumprido
          </span>
          <span className="inline-flex items-center gap-1">
            <Shield className="h-3 w-3 text-[#38BDF8]" aria-hidden="true" /> Escudo
          </span>
          <span className="inline-flex items-center gap-1">
            <X className="h-3 w-3 text-sf-forca" aria-hidden="true" /> Falha
          </span>
          <span className="inline-flex items-center gap-1">
            <Minus className="h-3 w-3 text-slate-300" aria-hidden="true" /> Neutro
          </span>
        </div>
      </div>

      {/* Filter chips */}
      <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          data-testid="heatmap-filter-all"
          aria-pressed={filterSlug === 'all'}
          onClick={() => setFilterSlug('all')}
          className={`min-h-[36px] shrink-0 rounded-full border px-3 text-xs font-semibold ${
            filterSlug === 'all'
              ? 'border-sf-disciplina-gold bg-sf-disciplina-gold/15 text-sf-disciplina-gold'
              : 'border-sf-border bg-sf-void text-sf-text-secondary'
          }`}
        >
          Todos
        </button>
        {primaryAttributes.map((attr) => {
          const active = filterSlug === attr.slug;
          return (
            <button
              key={attr.id}
              type="button"
              data-testid={`heatmap-filter-${attr.slug}`}
              aria-pressed={active}
              onClick={() => setFilterSlug(attr.slug)}
              className={`min-h-[36px] shrink-0 rounded-full border px-3 text-xs font-semibold ${
                active
                  ? 'border-sf-inteligencia bg-sf-inteligencia/15 text-sf-inteligencia'
                  : 'border-sf-border bg-sf-void text-sf-text-secondary'
              }`}
            >
              {attr.name}
            </button>
          );
        })}
      </div>

      {/* 5 x 7 grid (fits cleanly in 360px: 7x40px + 6x4px = 304px) */}
      <div className="mt-3 grid grid-cols-7 gap-1" role="grid" aria-label="Calendário de 35 dias">
        {days.map((dateKey) => {
          const info = getCellInfo(dateKey);
          const isSelected = selectedDate === dateKey;
          return (
            <button
              key={dateKey}
              type="button"
              data-testid={`heatmap-cell-${dateKey}`}
              aria-label={`${dateKey}: ${info.label}`}
              aria-pressed={isSelected}
              onClick={() => setSelectedDate(dateKey)}
              className={`flex min-h-[40px] flex-col items-center justify-center rounded-[8px] border font-mono text-[10px] transition-colors sm:min-h-[44px] ${info.classes} ${
                isSelected ? 'ring-2 ring-sf-text ring-offset-1 ring-offset-sf-surface' : ''
              }`}
            >
              {info.kind === 'completed' && <Check className="h-3 w-3" aria-hidden="true" />}
              {info.kind === 'shielded' && <Shield className="h-3 w-3" aria-hidden="true" />}
              {info.kind === 'failed' && <X className="h-3 w-3" aria-hidden="true" />}
              {info.kind === 'rest' && <Minus className="h-3 w-3" aria-hidden="true" />}
              {info.kind === 'today' && (
                <span className="h-2 w-2 rounded-full bg-sf-disciplina-gold" aria-hidden="true" />
              )}
              {info.kind === 'empty' && <span className="h-1 w-1 rounded-full bg-sf-text-muted/50" />}
              <span className="mt-0.5 tabular-nums leading-none">
                {formatDateShortPtBr(dateKey).slice(0, 2)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected cell detail panel */}
      <div
        data-testid="heatmap-detail-panel"
        className="mt-3 rounded-[10px] border border-sf-border bg-sf-void/70 px-3 py-2.5 text-xs"
      >
        <p className="font-mono font-bold tabular-nums text-sf-text">
          {formatDateFullPtBr(selectedDate)} · {selectedInfo.label}
        </p>
        <p className="mt-0.5 text-sf-text-secondary">{selectedInfo.detail}</p>
      </div>
    </section>
  );
}
