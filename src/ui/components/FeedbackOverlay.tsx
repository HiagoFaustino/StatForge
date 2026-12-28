import { Shield, Sparkles, Trophy } from 'lucide-react';
import type { FeedbackEvent } from '../../core';

export interface SystemOverlayData {
  id: string;
  event: FeedbackEvent;
}

export function FeedbackOverlay({ overlay }: { overlay: SystemOverlayData | null }) {
  if (!overlay) return null;

  const { event } = overlay;
  let eyebrow = 'SISTEMA';
  let title = event.label ?? 'Conquista!';
  let accent = event.accentHex ?? '#22D3EE';
  let Icon = Sparkles;

  switch (event.type) {
    case 'tactical_rank_up':
      eyebrow = 'RANK UP!';
      title = event.rankLabel ? `Rank ${event.rankLabel}` : event.label ?? 'Nova Patente';
      accent = '#A855F7';
      Icon = Trophy;
      break;
    case 'attribute_level_up':
      eyebrow = 'LEVEL UP!';
      title = event.label ? `${event.label} · NV ${event.level ?? ''}` : 'Subiu de Nível';
      accent = event.accentHex ?? '#22D3EE';
      Icon = Trophy;
      break;
    case 'pr_achieved':
      eyebrow = 'PR BATIDO!';
      title = event.label ?? 'Novo Recorde';
      accent = '#22C55E';
      Icon = Trophy;
      break;
    case 'discipline_shield_used':
    case 'discipline_shield_earned':
      eyebrow = event.type === 'discipline_shield_earned' ? 'ESCUDO CONQUISTADO' : 'ESCUDO ATIVADO';
      title = event.label ?? 'Proteção de Streak';
      accent = '#38BDF8';
      Icon = Shield;
      break;
    default:
      return null;
  }

  return (
    <div
      data-testid="system-feedback-overlay"
      aria-live="polite"
      className="sf-animate-overlay pointer-events-none fixed left-1/2 top-16 z-[60] w-[min(90vw,340px)] -translate-x-1/2 lg:top-6"
    >
      <div
        className="relative overflow-hidden rounded-[16px] border bg-sf-elevated/95 px-4 py-3 shadow-sf-card backdrop-blur-md"
        style={{
          borderColor: accent,
          boxShadow: `0 0 26px ${accent}44, 0 10px 28px rgba(0,0,0,0.45)`,
        }}
      >
        <span
          aria-hidden="true"
          className="absolute left-0 top-0 h-3 w-3 border-l-2 border-t-2"
          style={{ borderColor: accent }}
        />
        <span
          aria-hidden="true"
          className="absolute bottom-0 right-0 h-3 w-3 border-b-2 border-r-2"
          style={{ borderColor: accent }}
        />

        <div className="flex items-center gap-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px]"
            style={{ backgroundColor: `${accent}22`, color: accent }}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p
              className="font-mono text-[10px] font-bold uppercase tracking-[0.12em]"
              style={{ color: accent }}
            >
              {eyebrow}
            </p>
            <p className="truncate text-sm font-bold text-sf-text">{title}</p>
            {event.detail && (
              <p className="truncate font-mono text-[11px] tabular-nums text-sf-text-secondary">
                {event.detail}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
