import { useMemo, useRef, useState } from 'react';
import {
  Cloud,
  Download,
  Flame,
  HardDrive,
  Lock,
  LogOut,
  Moon,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  calculateTacticalRank,
  MAX_PRIMARY_ATTRIBUTES,
  MIN_PRIMARY_ATTRIBUTES,
  type Attribute,
  type DayCutoffHour,
} from '../../core';
import { useStatForge } from '../context/StatForgeContext';
import { AttributeDiamondChart } from '../components/AttributeDiamondChart';
import { AttributeFormModal } from '../components/AttributeFormModal';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { ModeBadge } from '../components/StateBlocks';
import { getAttributeTheme } from '../utils/attributes';

const CUTOFF_HOURS: readonly DayCutoffHour[] = [0, 1, 2, 3, 4];

export function ProfilePage() {
  const {
    session,
    mode,
    attributes,
    primaryAttributes,
    disciplineState,
    dayCutoffHour,
    soundEnabled,
    motionMode,
    toggleSound,
    testSound,
    setMotionMode,
    syncStatus,
    canUseBackup,
    updatePreferences,
    createAttribute,
    updateAttribute,
    deleteAttribute,
    exportBackup,
    importBackup,
    signOut,
    setActiveTab,
  } = useStatForge();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingImport, setPendingImport] = useState<unknown | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);

  const [attrModalOpen, setAttrModalOpen] = useState(false);
  const [editingAttr, setEditingAttr] = useState<Attribute | null>(null);
  const [attrToDelete, setAttrToDelete] = useState<Attribute | null>(null);
  const [attrBusy, setAttrBusy] = useState(false);

  const rankInfo = useMemo(() => calculateTacticalRank(attributes), [attributes]);

  if (!session) return null;

  const { profile } = session;
  const initials = profile.displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const canCreateMore = primaryAttributes.length < MAX_PRIMARY_ATTRIBUTES;
  const canDeletePrimary = primaryAttributes.length > MIN_PRIMARY_ATTRIBUTES;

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

  const handleConfirmDeleteAttr = async () => {
    if (!attrToDelete) return;
    setAttrBusy(true);
    try {
      await deleteAttribute(attrToDelete.id);
      setAttrToDelete(null);
    } finally {
      setAttrBusy(false);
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
          Personagem, Atributos & Preferências
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-sf-text">Perfil</h1>
      </header>

      {/* Character Global Level + XP Progress ([F4-1]) */}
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

        {/* Character XP Bar (starts Nv.1 with 0 XP) */}
        <div
          data-testid="character-level-card"
          className="mt-5 rounded-[12px] border border-sf-disciplina-violet/35 bg-sf-void/60 p-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="flex items-center gap-1.5 font-bold text-sf-disciplina-violet-text">
              <Trophy className="h-4 w-4 text-sf-disciplina-gold" aria-hidden="true" />
              <span data-testid="character-level-label" className="text-sf-text">
                NV {String(rankInfo.characterLevel).padStart(2, '0')} · {rankInfo.label}
              </span>
            </span>
            <span
              data-testid="character-xp-label"
              className="font-mono tabular-nums text-sf-text-secondary"
            >
              {rankInfo.xpProgress.xpInCurrentLevel} / {rankInfo.xpProgress.xpRequiredForNextLevel} XP
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-sf-surface">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${rankInfo.xpProgress.progressPercent}%`,
                background: 'linear-gradient(90deg, #22D3EE 0%, #A855F7 55%, #FACC15 100%)',
              }}
            />
          </div>
          <p className="mt-1.5 font-mono text-[10px] tabular-nums text-sf-text-muted">
            XP total acumulado: {rankInfo.totalXp} XP
            {rankInfo.nextRankLabel
              ? ` · Próxima patente: ${rankInfo.nextRankLabel} (Nv.${rankInfo.nextRankMinLevel})`
              : ' · Patente máxima atingida'}
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-[12px] border border-sf-border bg-sf-void/60 p-3">
            <p className="font-mono text-[10px] uppercase text-sf-text-secondary">XP Total</p>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-sf-inteligencia">
              {rankInfo.totalXp}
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

      {/* Dynamic N-Axis Radar Chart ([F3-2] + [F4-2]) */}
      <section className="rounded-[16px] border border-sf-border bg-sf-surface p-4 shadow-sf-card sm:p-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-sf-disciplina-violet-text">
              Status do Sistema
            </p>
            <h2 className="text-base font-bold text-sf-text">Radar de Atributos</h2>
          </div>
          <span className="rounded-full border border-sf-disciplina-violet/45 bg-sf-disciplina-violet/15 px-2.5 py-1 font-mono text-[11px] font-bold tabular-nums text-sf-disciplina-violet-text">
            {rankInfo.label} · Nv.{rankInfo.characterLevel}
          </span>
        </div>
        <AttributeDiamondChart attributes={attributes} />
      </section>

      {/* Custom Attributes CRUD ([F4-2] — Disciplina fixed) */}
      <section
        data-testid="my-attributes-section"
        className="rounded-[16px] border border-sf-border bg-sf-surface p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-sf-text">Meus Atributos</h2>
            <p className="text-xs text-sf-text-secondary">
              Personalize seus atributos principais ({primaryAttributes.length}/{MAX_PRIMARY_ATTRIBUTES}
              ). Disciplina é fixa.
            </p>
          </div>

          <button
            type="button"
            data-testid="attr-new-btn"
            disabled={!canCreateMore}
            onClick={() => {
              setEditingAttr(null);
              setAttrModalOpen(true);
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] bg-sf-inteligencia px-3.5 text-xs font-bold text-sf-void transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
            <span>Novo atributo</span>
          </button>
        </div>

        <ul className="mt-3 divide-y divide-sf-border">
          {attributes.map((attr) => {
            const theme = getAttributeTheme(attr);
            const Icon = theme.icon;
            const isFixed = attr.kind === 'special' || attr.slug === 'disciplina';
            return (
              <li
                key={attr.id}
                data-testid={`manage-attr-${attr.slug}`}
                className="flex items-center justify-between gap-2 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]"
                    style={{ backgroundColor: theme.softBg, color: theme.color }}
                  >
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-sf-text">{attr.name}</p>
                    <p className="font-mono text-[10px] tabular-nums text-sf-text-muted">
                      NV {String(attr.level).padStart(2, '0')} · {attr.totalXp} XP
                    </p>
                  </div>
                </div>

                {isFixed ? (
                  <span
                    data-testid="attr-fixed-badge-disciplina"
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-sf-disciplina-gold/40 bg-sf-disciplina-gold/12 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase text-sf-disciplina-gold"
                  >
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    Fixo
                  </span>
                ) : (
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      data-testid={`attr-edit-${attr.slug}`}
                      aria-label={`Editar atributo ${attr.name}`}
                      onClick={() => {
                        setEditingAttr(attr);
                        setAttrModalOpen(true);
                      }}
                      className="flex h-11 w-11 items-center justify-center rounded-[10px] text-sf-text-secondary hover:bg-sf-elevated hover:text-sf-text"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    {canDeletePrimary && (
                      <button
                        type="button"
                        data-testid={`attr-delete-${attr.slug}`}
                        aria-label={`Excluir atributo ${attr.name}`}
                        onClick={() => setAttrToDelete(attr)}
                        className="flex h-11 w-11 items-center justify-center rounded-[10px] text-sf-text-secondary hover:bg-sf-forca/15 hover:text-sf-forca"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Sistema Vivo — Áudio & Animações por dispositivo ([F3-1]) */}
      <section className="rounded-[16px] border border-sf-border bg-sf-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {soundEnabled ? (
              <Volume2 className="h-5 w-5 text-sf-inteligencia" aria-hidden="true" />
            ) : (
              <VolumeX className="h-5 w-5 text-sf-text-muted" aria-hidden="true" />
            )}
            <div>
              <h2 className="text-sm font-bold text-sf-text">Sistema Vivo — Som & Movimento</h2>
              <p className="text-[11px] text-sf-text-secondary">
                Preferência salva apenas neste dispositivo.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="profile-sound-test"
              onClick={testSound}
              className="min-h-[44px] rounded-[10px] border border-sf-border-strong bg-sf-void px-3 text-xs font-semibold text-sf-inteligencia transition-colors hover:border-sf-inteligencia/60"
            >
              Testar som
            </button>
            <button
              type="button"
              data-testid="profile-sound-toggle"
              aria-pressed={soundEnabled}
              onClick={toggleSound}
              className={`min-h-[44px] rounded-[10px] border px-3.5 text-xs font-bold transition-colors ${
                soundEnabled
                  ? 'border-sf-inteligencia bg-sf-inteligencia text-sf-void'
                  : 'border-sf-border-strong bg-sf-void text-sf-text-secondary'
              }`}
            >
              {soundEnabled ? 'Som: Ligado' : 'Som: Mudo'}
            </button>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-[12px] bg-sf-void p-1">
          <button
            type="button"
            data-testid="profile-motion-full"
            aria-pressed={motionMode === 'full'}
            onClick={() => setMotionMode('full')}
            className={`min-h-[44px] rounded-[10px] text-xs font-semibold transition-colors ${
              motionMode === 'full'
                ? 'bg-sf-elevated text-sf-text'
                : 'text-sf-text-secondary hover:text-sf-text'
            }`}
          >
            Movimento: Completo
          </button>
          <button
            type="button"
            data-testid="profile-motion-soft"
            aria-pressed={motionMode === 'soft'}
            onClick={() => setMotionMode('soft')}
            className={`min-h-[44px] rounded-[10px] text-xs font-semibold transition-colors ${
              motionMode === 'soft'
                ? 'bg-sf-elevated text-sf-text'
                : 'text-sf-text-secondary hover:text-sf-text'
            }`}
          >
            Movimento: Suave
          </button>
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

      <AttributeFormModal
        open={attrModalOpen}
        editingAttribute={editingAttr}
        canDelete={canDeletePrimary}
        onClose={() => {
          setAttrModalOpen(false);
          setEditingAttr(null);
        }}
        onSave={async (payload) => {
          if (editingAttr) {
            await updateAttribute(editingAttr.id, payload);
          } else {
            await createAttribute(payload);
          }
        }}
        onDelete={async (attributeId) => {
          await deleteAttribute(attributeId);
        }}
      />

      <ConfirmDeleteModal
        open={Boolean(attrToDelete)}
        title={`Excluir "${attrToDelete?.name ?? ''}"?`}
        description="As metas e o histórico de XP vinculados a este atributo serão removidos."
        busy={attrBusy}
        onCancel={() => setAttrToDelete(null)}
        onConfirm={() => void handleConfirmDeleteAttr()}
      />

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
