import { CheckSquare, Dumbbell, LayoutDashboard, ShieldCheck, User } from 'lucide-react';
import type { NavTab } from '../context/StatForgeContext';

interface BottomNavProps {
  activeTab: NavTab;
  onSelect: (tab: NavTab) => void;
}

interface NavItemDef {
  id: NavTab;
  label: string;
  ariaLabel: string;
  matchTabs: NavTab[];
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: readonly NavItemDef[] = [
  { id: 'hud', label: 'HUD', ariaLabel: 'HUD', matchTabs: ['hud'], icon: LayoutDashboard },
  { id: 'goals', label: 'Metas', ariaLabel: 'Metas', matchTabs: ['goals'], icon: CheckSquare },
  {
    id: 'workout',
    label: 'Treinos',
    ariaLabel: 'Treinos',
    matchTabs: ['workout', 'run'],
    icon: Dumbbell,
  },
  {
    id: 'discipline',
    label: 'Disciplina',
    ariaLabel: 'Disciplina',
    matchTabs: ['discipline'],
    icon: ShieldCheck,
  },
  {
    id: 'profile',
    label: 'Perfil',
    ariaLabel: 'Perfil e Histórico',
    matchTabs: ['profile', 'history'],
    icon: User,
  },
];

export function BottomNav({ activeTab, onSelect }: BottomNavProps) {
  return (
    <nav
      aria-label="Navegação principal mobile"
      className="sf-nav-pb fixed inset-x-0 bottom-0 z-40 border-t border-sf-border bg-sf-base/95 shadow-sf-nav backdrop-blur-md lg:hidden"
    >
      <div className="grid h-16 grid-cols-5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.matchTabs.includes(activeTab);
          const activeColor = item.id === 'discipline' ? '#FACC15' : '#22D3EE';
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`nav-${item.id === 'workout' ? 'training' : item.id}`}
              aria-label={item.ariaLabel}
              aria-current={active ? 'page' : undefined}
              onClick={() => onSelect(item.id)}
              className="relative flex min-h-[44px] flex-col items-center justify-center gap-1 px-0.5 transition-colors"
              style={{ color: active ? activeColor : 'var(--sf-text-secondary)' }}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 top-0 h-[2px] rounded-full"
                  style={{ backgroundColor: activeColor }}
                />
              )}
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="whitespace-nowrap text-[10px] font-semibold tracking-tight">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
