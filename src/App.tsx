import { useMemo, useState } from 'react';
import { Flame, Loader2, Shield, Volume2, VolumeX } from 'lucide-react';
import { calculateTacticalRank, type DateKey, type DayOfWeek, type Goal } from './core';
import { BottomNav } from './ui/components/BottomNav';
import { BrandLogo } from './ui/components/BrandLogo';
import { DesktopSidebar } from './ui/components/DesktopSidebar';
import { FeedbackOverlay } from './ui/components/FeedbackOverlay';
import { FeedbackToasts } from './ui/components/FeedbackToasts';
import { GoalFormModal } from './ui/components/GoalFormModal';
import { ModeBadge } from './ui/components/StateBlocks';
import { StatForgeProvider, useStatForge } from './ui/context/StatForgeContext';
import { AuthPage } from './ui/pages/AuthPage';
import { DisciplinePage } from './ui/pages/DisciplinePage';
import { GoalsPage } from './ui/pages/GoalsPage';
import { HistoryPage } from './ui/pages/HistoryPage';
import { HudPage } from './ui/pages/HudPage';
import { ProfilePage } from './ui/pages/ProfilePage';
import { TrainingPage } from './ui/pages/TrainingPage';
import { formatDateShortPtBr } from './ui/utils/date';

function StatForgeShell() {
  const {
    mode,
    authLoading,
    session,
    activeTab,
    setActiveTab,
    attributes,
    primaryAttributes,
    disciplineState,
    effectiveDate,
    isDateSimulated,
    signOut,
    createGoal,
    updateGoal,
    deleteGoal,
    toast,
    dismissToast,
    pauseToastTimer,
    resumeToastTimer,
    triggerToastUndo,
    levelUpBanner,
    dismissLevelUp,
    systemOverlay,
    soundEnabled,
    motionMode,
    toggleSound,
  } = useStatForge();

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

  const rankInfo = useMemo(
    () => (attributes.length > 0 ? calculateTacticalRank(attributes) : undefined),
    [attributes],
  );

  if (authLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-sf-base text-sf-text-secondary">
        <div className="flex items-center gap-2.5 text-sm font-medium">
          <Loader2 className="h-5 w-5 animate-spin text-sf-inteligencia" />
          <span>Inicializando StatForge...</span>
        </div>
      </main>
    );
  }

  if (!session) {
    return <AuthPage />;
  }

  const openNewGoal = () => {
    setEditingGoal(null);
    setGoalModalOpen(true);
  };

  const openEditGoal = (goal: Goal) => {
    setEditingGoal(goal);
    setGoalModalOpen(true);
  };

  const handleSaveGoal = async (payload: {
    attributeId: string;
    title: string;
    description: string | null;
    xpReward: number;
    scheduledDays: DayOfWeek[];
    startDate?: DateKey;
  }) => {
    if (editingGoal) {
      await updateGoal(editingGoal.id, payload);
    } else {
      await createGoal(payload);
    }
  };

  return (
    <div
      data-sf-motion={motionMode}
      className="flex min-h-screen w-full overflow-x-hidden bg-sf-base text-sf-text"
    >
      <DesktopSidebar
        activeTab={activeTab}
        onSelect={setActiveTab}
        profile={session.profile}
        mode={mode}
        disciplineState={disciplineState}
        rankInfo={rankInfo}
        soundEnabled={soundEnabled}
        onToggleSound={toggleSound}
        onSignOut={() => void signOut()}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Persistent Sandbox Banner when date is simulated */}
        {isDateSimulated && (
          <div
            data-testid="sandbox-simulated-banner"
            className="flex items-center justify-between gap-2 border-b border-sf-disciplina-gold/60 bg-sf-disciplina-gold/15 px-4 py-1.5 text-xs font-semibold text-sf-disciplina-gold"
          >
            <span>SANDBOX DEMO • Data simulada: {formatDateShortPtBr(effectiveDate)}</span>
            <button
              type="button"
              onClick={() => setActiveTab('discipline')}
              className="rounded px-2 py-0.5 text-[11px] font-bold underline"
            >
              Gerenciar
            </button>
          </div>
        )}

        {/* Compact Mobile Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-sf-border bg-sf-base/95 px-4 backdrop-blur-md lg:hidden">
          <div className="flex items-center gap-2">
            <BrandLogo size="sm" />
            <span className="font-sans text-sm font-bold tracking-tight text-sf-text">
              StatForge
            </span>
          </div>

          <div className="flex items-center gap-1">
            <ModeBadge mode={mode} compact />
            {disciplineState && (
              <span className="inline-flex items-center gap-1 rounded-full border border-sf-disciplina-gold/40 bg-sf-disciplina-gold/12 px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-sf-disciplina-gold">
                <Flame className="h-3 w-3" aria-hidden="true" />
                {disciplineState.currentStreak}d
              </span>
            )}
            {disciplineState && disciplineState.streakShields > 0 && (
              <span className="inline-flex items-center gap-0.5 rounded-full border border-[#38BDF8]/45 bg-[#38BDF8]/12 px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#38BDF8]">
                <Shield className="h-3 w-3" aria-hidden="true" />
                {disciplineState.streakShields}
              </span>
            )}
            <button
              type="button"
              data-testid="mobile-sound-toggle"
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? 'Silenciar efeitos sonoros' : 'Ativar efeitos sonoros'}
              onClick={toggleSound}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] text-sf-text-secondary transition-colors hover:bg-sf-elevated hover:text-sf-text"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-sf-inteligencia" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4 text-sf-text-muted" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="sf-safe-pb mx-auto w-full max-w-[1200px] flex-1 px-4 pt-5 md:px-6 lg:px-8 lg:pb-10 lg:pt-7">
          <div key={activeTab} className="sf-animate-enter">
            {activeTab === 'hud' && <HudPage onRequestNewGoal={openNewGoal} />}
            {activeTab === 'goals' && (
              <GoalsPage onOpenNewGoal={openNewGoal} onEditGoal={openEditGoal} />
            )}
            {activeTab === 'workout' && <TrainingPage initialMode="workout" />}
            {activeTab === 'run' && <TrainingPage initialMode="run" />}
            {activeTab === 'discipline' && <DisciplinePage />}
            {activeTab === 'history' && <HistoryPage />}
            {activeTab === 'profile' && <ProfilePage />}
          </div>
        </main>
      </div>

      <BottomNav activeTab={activeTab} onSelect={setActiveTab} />

      <GoalFormModal
        open={goalModalOpen}
        editingGoal={editingGoal}
        primaryAttributes={primaryAttributes}
        bonusPercent={disciplineState?.bonusPercent ?? 0}
        effectiveDate={effectiveDate}
        onClose={() => setGoalModalOpen(false)}
        onSave={handleSaveGoal}
        onDelete={async (goalId) => {
          await deleteGoal(goalId);
        }}
      />

      <FeedbackOverlay overlay={systemOverlay} />

      <FeedbackToasts
        toast={toast}
        onDismissToast={dismissToast}
        onPauseToast={pauseToastTimer}
        onResumeToast={resumeToastTimer}
        onUndoToast={() => void triggerToastUndo()}
        levelUp={levelUpBanner}
        onDismissLevelUp={dismissLevelUp}
      />
    </div>
  );
}

export function App() {
  return (
    <StatForgeProvider>
      <StatForgeShell />
    </StatForgeProvider>
  );
}

export default App;
