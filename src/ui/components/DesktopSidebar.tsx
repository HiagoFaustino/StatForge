import {
  CheckSquare,
  Dumbbell,
  Flame,
  Footprints,
  History,
  LayoutDashboard,
  LogOut,
  Shield,
  ShieldCheck,
  Trophy,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  DataMode,
  DisciplineState,
  TacticalRankInfo,
  UserProfile,
} from '../../core';
import type { NavTab } from '../context/StatForgeContext';
import { BrandLogo } from './BrandLogo';

interface DesktopSidebarProps {
  activeTab: NavTab;
  onSelect: (tab: NavTab) => void;
  profile: UserProfile;
  mode: DataMode;
  disciplineState: DisciplineState | null;
  rankInfo?: TacticalRankInfo;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSignOut: () => void;
}

const CORE_ITEMS: readonly { id: NavTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'hud', label: 'Painel HUD', icon: LayoutDashboard },
  { id: 'goals', label: 'Metas Diárias', icon: CheckSquare },
  { id: 'discipline', label: 'Disciplina', icon: ShieldCheck },
  { id: 'history', label: 'Histórico', icon: History },
  { id: 'profile', label: 'Perfil', icon: User },
];

const FREE_ITEMS: readonly { id: NavTab; label: string; accent: string; icon: typeof Dumbbell }[] = [
  { id: 'workout', label: 'Academia', accent: '#FF4D5A', icon: Dumbbell },
  { id: 'run', label: 'Corrida', accent: '#22C55E', icon: Footprints },
];

export function DesktopSidebar({
  activeTab,
  onSelect,
  profile,
  mode,
  disciplineState,
  rankInfo,
  soundEnabled,
  onToggleSound,
  onSignOut,
}: DesktopSidebarProps) {
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-sf-border bg-sf-surface lg:flex">
      {/* Brand + User Name */}
      <div className="flex items-center justify-between border-b border-sf-border px-5 py-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <BrandLogo size="md" />
          <div className="min-w-0">
            <p
              data-testid="sidebar-user-name"
              className="truncate font-sans text-base font-bold leading-none tracking-tight text-sf-text"
              title={profile.displayName}
            >
              {profile.displayName || 'StatForge'}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.06em] text-sf-text-muted">
                StatForge
              </span>
              {rankInfo && (
                <span className="inline-flex items-center gap-1 rounded bg-sf-disciplina-violet/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.06em] text-sf-disciplina-violet-text">
                  <Trophy className="h-2.5 w-2.5" aria-hidden="true" />
                  {rankInfo.label} · Nv.{rankInfo.totalLevel}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mini status */}
      {disciplineState && (
        <div className="mx-4 mt-4 rounded-[12px] border border-sf-disciplina-violet/35 bg-sf-void/60 px-3 py-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-sf-text">
              <Flame className="h-3.5 w-3.5 text-sf-disciplina-gold" aria-hidden="true" />
              <span className="tabular-nums">{disciplineState.currentStreak}d</span>
            </span>
            <span className="rounded-full bg-sf-disciplina-gold px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums text-sf-void">
              +{disciplineState.bonusPercent}% XP
            </span>
            <span className="flex items-center gap-1 font-mono text-[11px] font-semibold tabular-nums text-[#38BDF8]">
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              {disciplineState.streakShields}
            </span>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav aria-label="Navegação principal desktop" className="mt-4 flex-1 overflow-y-auto px-3">
        <p className="px-3 pb-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-sf-text-muted">
          Core
        </p>
        <div className="space-y-1">
          {CORE_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const activeColor = item.id === 'discipline' ? '#FACC15' : '#22D3EE';
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`sidebar-${item.id}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelect(item.id)}
                className="relative flex min-h-[44px] w-full items-center gap-3 rounded-[10px] px-3 text-sm font-medium transition-colors hover:bg-sf-elevated"
                style={{
                  backgroundColor: active ? 'rgba(27, 36, 52, 0.9)' : undefined,
                  color: active ? activeColor : 'var(--sf-text-secondary)',
                }}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-2 left-0 w-[3px] rounded-full"
                    style={{ backgroundColor: activeColor }}
                  />
                )}
                <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Independent Training Diaries */}
        <div className="mt-5 border-t border-sf-border pt-4">
          <div className="flex items-center justify-between px-3 pb-1.5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-sf-text-muted">
              Diário Livre
            </p>
            <span className="font-mono text-[9px] text-sf-text-muted">sem XP</span>
          </div>
          <div className="space-y-1">
            {FREE_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`sidebar-${item.id}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onSelect(item.id)}
                  className="relative flex min-h-[44px] w-full items-center gap-3 rounded-[10px] px-3 text-sm font-medium transition-colors hover:bg-sf-elevated"
                  style={{
                    backgroundColor: active ? 'rgba(27, 36, 52, 0.9)' : undefined,
                    color: active ? item.accent : 'var(--sf-text-secondary)',
                  }}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-2 left-0 w-[3px] rounded-full"
                      style={{ backgroundColor: item.accent }}
                    />
                  )}
                  <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Footer account */}
      <div className="border-t border-sf-border p-4">
        <div className="mb-2.5 flex items-center justify-between">
          <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
              mode === 'local'
                ? 'border-sf-disciplina-gold/45 bg-sf-disciplina-gold/12 text-sf-disciplina-gold'
                : 'border-sf-inteligencia/45 bg-sf-inteligencia/12 text-sf-inteligencia'
            }`}
          >
            {mode === 'local' ? 'Modo Local' : 'Supabase Sync'}
          </span>
          {profile.isDemo && (
            <span className="font-mono text-[10px] font-semibold text-sf-disciplina-violet-text">
              DEMO
            </span>
          )}
        </div>
        <p className="truncate text-sm font-semibold text-sf-text">{profile.displayName}</p>
        <p className="truncate text-xs text-sf-text-secondary">{profile.email}</p>
        <button
          type="button"
          data-testid="sidebar-sound-toggle"
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? 'Silenciar efeitos sonoros' : 'Ativar efeitos sonoros'}
          onClick={onToggleSound}
          className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] border border-sf-border bg-sf-void/70 text-xs font-semibold text-sf-text-secondary transition-colors hover:border-sf-inteligencia/50 hover:text-sf-text"
        >
          {soundEnabled ? (
            <>
              <Volume2 className="h-4 w-4 text-sf-inteligencia" aria-hidden="true" />
              <span>Som ligado</span>
            </>
          ) : (
            <>
              <VolumeX className="h-4 w-4 text-sf-text-muted" aria-hidden="true" />
              <span>Som mudo</span>
            </>
          )}
        </button>

        <button
          type="button"
          data-testid="sidebar-signout"
          onClick={onSignOut}
          className="mt-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] border border-sf-border-strong bg-sf-elevated text-xs font-semibold text-sf-text transition-colors hover:border-sf-forca/50 hover:text-sf-forca"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Sair da conta</span>
        </button>
      </div>
    </aside>
  );
}
