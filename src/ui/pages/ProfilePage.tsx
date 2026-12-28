import { useMemo, useRef, useState } from 'react';
import {
  Cloud,
  Download,
  Flame,
  HardDrive,
  LogOut,
  Moon,
  Sparkles,
  Trophy,
  Upload,
} from 'lucide-react';
import { calculateTacticalRank, type DayCutoffHour } from '../../core';
import { useStatForge } from '../context/StatForgeContext';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { ModeBadge } from '../components/StateBlocks';

const CUTOFF_HOURS: readonly DayCutoffHour[] = [0, 1, 2, 3, 4];

export function ProfilePage() {
  const {
    session,
    mode,
    attributes,
    disciplineState,
    dayCutoffHour,
    syncStatus,
    canUseBackup,
    updatePreferences,
    exportBackup,
    importBackup,
    signOut,
    setActiveTab,
  } = useStatForge();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingImport, setPendingImport] = useState<unknown | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);

  const rankInfo = useMemo(() => calculateTacticalRank(attributes), [attributes]);

  if (!session) return null;

  const { profile } = session;
  const initials = profile.displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const totalXp = attributes.reduce((sum, a) => sum + a.totalXp, 0);

  const handleExport = async () => {
    setBackupError(null);
    setBackupBusy(true);
    try {
      const payload = await exportBackup();
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `statforge-backup-${profile.displayName.toLowerCase().replace(/\s+/g, '-')}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setBackupError(err instanceof Error ? err.message : 'Erro ao exportar backup.');
    } finally {
      setBackupBusy(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setBackupError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      setPendingImport(parsed);
    } catch {
      setBackupError('Arquivo JSON inválido. Selecione um backup exportado pelo StatForge.');
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmImport = async () => {
    if (!pendingImport) return;
    setBackupBusy(true);
    try {
      await importBackup(pendingImport);
      setPendingImport(null);
    } catch (err) {
      setBackupError(err instanceof Error ? err.message : 'Erro ao importar backup.');
      setPendingImport(null);
    } finally {
      setBackupBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Mobile switcher Perfil | Histórico */}
      <div className="grid grid-cols-2 gap-1 rounded-[12px] border border-sf-border bg-sf-void p-1 lg:hidden">
        <button
          type="button"
          data-testid="profile-switcher-profile"
          aria-pressed
          className="min-h-[44px] rounded-[10px] bg-sf-elevated text-sm font-semibold text-sf-text"
        >
          Perfil
        </button>
        <button
          type="button"
          data-testid="profile-switcher-history"
          aria-pressed={false}
          onClick={() => setActiveTab('history')}
          className="min-h-[44px] rounded-[10px] text-sm font-semibold text-sf-text-secondary hover:text-sf-text"
        >
          Histórico
        </button>
      </div>

      <header>
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-sf-inteligencia">
          Conta, Rank & Preferências
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-sf-text">Perfil</h1>
      </header>

      {/* Account Card */}
      <section className="rounded-[16px] border border-sf-border bg-sf-surface p-5 shadow-sf-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-sf-inteligencia/45 bg-gradient-to-br from-sf-inteligencia/25 to-sf-disciplina-violet/30 font-mono text-base font-bold text-sf-text">
              {initials || 'SF'}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-lg font-bold text-sf-text">
                  {profile.displayName}
                </h2>
                {profile.isDemo && (
                  <span className="rounded-full border border-sf-disciplina-violet/45 bg-sf-disciplina-violet/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-sf-disciplina-violet-text">
                    DEMO
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-sf-text-secondary">{profile.email}</p>
            </div>
          </div>

          <button
            type="button"
            data-testid="profile-signout-btn"
            onClick={() => void signOut()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[12px] border border-sf-forca/45 bg-sf-forca/10 px-4 text-sm font-semibold text-sf-forca transition-colors hover:bg-sf-forca/20"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sair / Trocar conta</span>
          </button>
        </div>

        {/* Tactical Rank Progress */}
        <div className="mt-5 rounded-[12px] border border-sf-disciplina-violet/35 bg-sf-void/60 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="flex items-center gap-1.5 font-bold text-sf-disciplina-violet-text">
              <Trophy className="h-4 w-4 text-sf-disciplina-gold" aria-hidden="true" />
              Rank Tático: <span className="text-sf-text">{rankInfo.label}</span>
            </span>
            <span className="font-mono tabular-nums text-sf-text-secondary">
              {rankInfo.nextRankLabel
                ? `Soma Nv.${rankInfo.totalLevel} → ${rankInfo.nextRankLabel} (${rankInfo.levelsUntilNext} nv)`
                : `Soma Nv.${rankInfo.totalLevel} (Patente máxima)`}
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-sf-surface">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${rankInfo.progressPercent}%`,
                background: 'linear-gradient(90deg, #A855F7 0%, #FACC15 100%)',
              }}
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-[12px] border border-sf-border bg-sf-void/60 p-3">
            <p className="font-mono text-[10px] uppercase text-sf-text-secondary">XP Acumulado</p>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-sf-inteligencia">
              {totalXp}
            </p>
          </div>
          <div className="rounded-[12px] border border-sf-border bg-sf-void/60 p-3">
            <p className="font-mono text-[10px] uppercase text-sf-text-secondary">Streak Atual</p>
            <p className="mt-1 flex items-center gap-1.5 font-mono text-lg font-bold tabular-nums text-sf-text">
              <Flame className="h-4 w-4 text-sf-disciplina-gold" aria-hidden="true" />
              {disciplineState?.currentStreak ?? 0}d
            </p>
          </div>
          <div className="col-span-2 rounded-[12px] border border-sf-border bg-sf-void/60 p-3 sm:col-span-1">
            <p className="font-mono text-[10px] uppercase text-sf-text-secondary">Bônus Ativo</p>
            <p className="mt-1 flex items-center gap-1 font-mono text-lg font-bold tabular-nums text-sf-disciplina-gold">
              <Sparkles className="h-4 w-4" aria-hidden="true" />+{disciplineState?.bonusPercent ?? 0}%
            </p>
          </div>
        </div>
      </section>

      {/* Madrugada Amiga (dayCutoffHour) */}
      <section className="rounded-[16px] border border-sf-border bg-sf-surface p-4">
        <div className="flex items-center gap-2">
          <Moon className="h-5 w-5 text-sf-disciplina-violet-text" aria-hidden="true" />
          <h2 className="text-sm font-bold text-sf-text">Madrugada Amiga — Horário de Virada</h2>
        </div>
        <p className="mt-1 text-xs text-sf-text-secondary">
          {dayCutoffHour === 0
            ? 'O dia vira exatamente à meia-noite (00:00).'
            : `Check-ins até ${String(dayCutoffHour).padStart(2, '0')}:00 ainda contam para o dia anterior.`}
        </p>
        <div className="mt-3 grid grid-cols-5 gap-1.5">
          {CUTOFF_HOURS.map((hour) => {
            const active = dayCutoffHour === hour;
            return (
              <button
                key={hour}
                type="button"
                data-testid={`cutoff-hour-${hour}`}
                aria-pressed={active}
                onClick={() => void updatePreferences({ dayCutoffHour: hour })}
                className={`min-h-[44px] rounded-[10px] border font-mono text-xs font-bold tabular-nums transition-colors ${
                  active
                    ? 'border-sf-inteligencia bg-sf-inteligencia text-sf-void'
                    : 'border-sf-border bg-sf-void text-sf-text-secondary hover:text-sf-text'
                }`}
              >
                {String(hour).padStart(2, '0')}h
              </button>
            );
          })}
        </div>
      </section>

      {/* Persistence & SyncQueue */}
      <section className="rounded-[16px] border border-sf-border bg-sf-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {mode === 'local' ? (
              <HardDrive className="h-5 w-5 text-sf-disciplina-gold" aria-hidden="true" />
            ) : (
              <Cloud className="h-5 w-5 text-sf-inteligencia" aria-hidden="true" />
            )}
            <h2 className="text-sm font-bold text-sf-text">Persistência & Backup</h2>
          </div>
          <ModeBadge mode={mode} />
        </div>
        <p className="mt-2 text-xs leading-relaxed text-sf-text-secondary">
          {mode === 'local'
            ? 'Dados salvos isoladamente por conta neste navegador (statforge:v1:user:<id>:data). Exporte um backup JSON periodicamente para proteger contra limpeza de cache.'
            : `Sincronizado com Supabase RLS. Status: ${syncStatus.isOnline ? 'Online' : 'Offline'}${syncStatus.pendingCount > 0 ? ` • ${syncStatus.pendingCount} pendente(s) na fila` : ''}.`}
        </p>

        {canUseBackup && (
          <div className="mt-3 space-y-2">
            {backupError && (
              <p role="alert" className="text-xs font-medium text-sf-forca">
                {backupError}
              </p>
            )}
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                data-testid="backup-export-btn"
                disabled={backupBusy}
                onClick={() => void handleExport()}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[12px] border border-sf-border-strong bg-sf-elevated px-4 text-xs font-semibold text-sf-text hover:bg-sf-border"
              >
                <Download className="h-4 w-4 text-sf-inteligencia" aria-hidden="true" />
                <span>Exportar backup (.json)</span>
              </button>

              <button
                type="button"
                data-testid="backup-import-btn"
                disabled={backupBusy}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[12px] border border-sf-border-strong bg-sf-elevated px-4 text-xs font-semibold text-sf-text hover:bg-sf-border"
              >
                <Upload className="h-4 w-4 text-sf-disciplina-gold" aria-hidden="true" />
                <span>Importar backup (.json)</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => void handleFileChange(e)}
              />
            </div>
          </div>
        )}
      </section>

      {/* Roadmap */}
      <section className="rounded-[14px] border border-dashed border-sf-border p-4 text-xs text-sf-text-muted">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-sf-disciplina-violet-text">
          Roadmap Futuro — Fase 3+
        </p>
        <p className="mt-1">
          Atributos customizáveis pelo usuário e Modo Férias / Pausa explícita.
        </p>
      </section>

      <ConfirmDeleteModal
        open={Boolean(pendingImport)}
        title="Substituir dados desta conta?"
        description="A importação substituirá apenas os dados da conta atualmente logada pelo conteúdo do backup JSON."
        busy={backupBusy}
        onCancel={() => setPendingImport(null)}
        onConfirm={() => void handleConfirmImport()}
      />
    </div>
  );
}
