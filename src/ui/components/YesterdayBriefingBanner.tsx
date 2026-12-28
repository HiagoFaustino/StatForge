import { Shield, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import type { DailyEvaluation } from '../../core';
import { formatDateShortPtBr } from '../utils/date';

interface YesterdayBriefingBannerProps {
  evaluations: DailyEvaluation[];
  onDismiss: () => void;
}

export function YesterdayBriefingBanner({
  evaluations,
  onDismiss,
}: YesterdayBriefingBannerProps) {
  if (evaluations.length === 0) return null;

  const completedCount = evaluations.filter((e) => e.status === 'completed').length;
  const shieldedCount = evaluations.filter((e) => e.status === 'shielded').length;
  const failedCount = evaluations.filter((e) => e.status === 'failed').length;
  const cappedAny = evaluations.some((e) =>
    e.attributePenalties.some((p) => p.cappedByOfflineLimit),
  );

  // Aggregate penalties by attribute
  const penaltyTotals = new Map<
    string,
    { name: string; deltaXp: number; demotedTo: number | null }
  >();
  for (const ev of evaluations) {
    for (const p of ev.attributePenalties) {
      if (p.deltaXp < 0) {
        const prev = penaltyTotals.get(p.attributeId) ?? {
          name: p.attributeName,
          deltaXp: 0,
          demotedTo: null,
        };
        penaltyTotals.set(p.attributeId, {
          name: p.attributeName,
          deltaXp: prev.deltaXp + p.deltaXp,
          demotedTo: p.demoted ? p.levelAfter : prev.demotedTo,
        });
      }
    }
  }

  const totalDiscLoss = evaluations
    .filter((e) => e.disciplineXpDelta < 0)
    .reduce((sum, e) => sum + e.disciplineXpDelta, 0);

  return (
    <section
      role="status"
      data-testid="yesterday-briefing-banner"
      className="rounded-[16px] border border-sf-border-strong bg-sf-elevated p-4 shadow-sf-card"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          {failedCount > 0 ? (
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-sf-forca" aria-hidden="true" />
          ) : shieldedCount > 0 ? (
            <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[#38BDF8]" aria-hidden="true" />
          ) : (
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-sf-energia" aria-hidden="true" />
          )}
          <div>
            <h2 className="text-sm font-bold text-sf-text">
              {evaluations.length === 1
                ? `Briefing de ${formatDateShortPtBr(evaluations[0].evaluationDate)}`
                : `Briefing de ${evaluations.length} dias ausentes`}
            </h2>
            <p className="mt-0.5 text-xs text-sf-text-secondary">
              Resumo automático do fechamento diário.
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Dispensar briefing"
          onClick={onDismiss}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] text-sf-text-secondary hover:bg-sf-surface hover:text-sf-text"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 space-y-1.5 text-xs">
        {completedCount > 0 && (
          <p className="font-medium text-sf-energia">
            ✓ {completedCount} dia(s) cumprido(s) integralmente.
          </p>
        )}
        {shieldedCount > 0 && (
          <p className="font-medium text-[#38BDF8]">
            🛡 {shieldedCount} Escudo de Disciplina consumido — streak e atributos protegidos!
          </p>
        )}
        {totalDiscLoss < 0 && (
          <p className="font-mono tabular-nums text-sf-forca">
            ✕ Disciplina {totalDiscLoss} XP ({failedCount} dia(s) falho(s) · streak zerado)
          </p>
        )}
        {Array.from(penaltyTotals.values()).map((pen) => (
          <p key={pen.name} className="font-mono tabular-nums text-sf-forca">
            ✕ {pen.name} {pen.deltaXp} XP
            {pen.demotedTo !== null ? ` (caiu p/ NV ${String(pen.demotedTo).padStart(2, '0')})` : ''}
          </p>
        ))}
        {cappedAny && (
          <p className="text-[11px] text-sf-disciplina-gold">
            Teto de proteção aplicado: máximo de 3 quedas seguidas por atributo em ausência longa.
          </p>
        )}
      </div>

      <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={onDismiss}
          className="min-h-[44px] rounded-[10px] bg-sf-inteligencia px-4 text-xs font-bold text-sf-void"
        >
          Retomar hoje
        </button>
      </div>
    </section>
  );
}
