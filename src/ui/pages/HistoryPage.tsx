import { useMemo, useState } from 'react';
import { addDays, calculateLevelProgress } from '../../core';
import { useStatForge } from '../context/StatForgeContext';
import { EmptyState } from '../components/StateBlocks';
import { getAttributeTheme } from '../utils/attributes';
import { formatRelativeGroupLabel } from '../utils/date';

export function HistoryPage() {
  const { attributes, xpEvents, effectiveDate, setActiveTab } = useStatForge();
  const [attrFilter, setAttrFilter] = useState<string>('all');

  const attrMap = useMemo(() => new Map(attributes.map((a) => [a.id, a])), [attributes]);
  const yesterday = useMemo(() => addDays(effectiveDate, -1), [effectiveDate]);

  const filteredEvents = useMemo(
    () =>
      attrFilter === 'all'
        ? xpEvents
        : xpEvents.filter((ev) => ev.attributeId === attrFilter),
    [xpEvents, attrFilter],
  );

  const grouped = useMemo(() => {
    const map = new Map<string, typeof filteredEvents>();
    for (const ev of filteredEvents) {
      const list = map.get(ev.eventDate) ?? [];
      list.push(ev);
      map.set(ev.eventDate, list);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filteredEvents]);

  return (
    <div className="space-y-5">
      {/* Mobile switcher Perfil | Histórico */}
      <div className="grid grid-cols-2 gap-1 rounded-[12px] border border-sf-border bg-sf-void p-1 lg:hidden">
        <button
          type="button"
          data-testid="profile-switcher-profile"
          aria-pressed={false}
          onClick={() => setActiveTab('profile')}
          className="min-h-[44px] rounded-[10px] text-sm font-semibold text-sf-text-secondary hover:text-sf-text"
        >
          Perfil
        </button>
        <button
          type="button"
          data-testid="profile-switcher-history"
          aria-pressed
          className="min-h-[44px] rounded-[10px] bg-sf-elevated text-sm font-semibold text-sf-text"
        >
          Histórico
        </button>
      </div>

      <header>
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-sf-inteligencia">
          Extrato Auditável de XP
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-sf-text">Histórico de XP</h1>
        <p className="mt-0.5 text-xs text-sf-text-secondary">
          Registros de Academia e Corrida são independentes e ficam em seus próprios diários.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Resumo por atributo">
        {attributes.map((attr) => {
          const theme = getAttributeTheme(attr.slug);
          const progress = calculateLevelProgress(attr.totalXp);
          return (
            <div
              key={attr.id}
              className="rounded-[14px] border border-sf-border bg-sf-surface p-3"
            >
              <p
                className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em]"
                style={{ color: theme.textColor }}
              >
                {attr.name}
              </p>
              <p className="mt-1 font-mono text-lg font-bold tabular-nums text-sf-text">
                NV {String(progress.level).padStart(2, '0')}
              </p>
              <p className="font-mono text-xs tabular-nums text-sf-text-secondary">
                {progress.totalXp} XP total
              </p>
            </div>
          );
        })}
      </section>

      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          aria-pressed={attrFilter === 'all'}
          onClick={() => setAttrFilter('all')}
          className={`min-h-[40px] shrink-0 rounded-full border px-3.5 text-xs font-semibold ${
            attrFilter === 'all'
              ? 'border-sf-inteligencia bg-sf-inteligencia/15 text-sf-inteligencia'
              : 'border-sf-border bg-sf-surface text-sf-text-secondary'
          }`}
        >
          Todos
        </button>
        {attributes.map((attr) => {
          const theme = getAttributeTheme(attr.slug);
          const active = attrFilter === attr.id;
          return (
            <button
              key={attr.id}
              type="button"
              aria-pressed={active}
              onClick={() => setAttrFilter(attr.id)}
              className="min-h-[40px] shrink-0 rounded-full border px-3.5 text-xs font-semibold"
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

      {grouped.length === 0 ? (
        <EmptyState
          title="Nenhum evento registrado ainda"
          description="Conclua uma meta diária ou aguarde o fechamento do dia para ver seu extrato de XP."
        />
      ) : (
        <div className="space-y-4">
          {grouped.map(([dateKey, items]) => (
            <section key={dateKey} className="space-y-2">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.06em] text-sf-text-secondary">
                {formatRelativeGroupLabel(dateKey, effectiveDate, yesterday)}
              </h2>
              <div className="divide-y divide-sf-border rounded-[14px] border border-sf-border bg-sf-surface">
                {items.map((ev) => {
                  const attr = attrMap.get(ev.attributeId);
                  const theme = getAttributeTheme(attr?.slug ?? 'inteligencia');
                  const positive = ev.deltaXp >= 0;
                  return (
                    <div key={ev.id} className="flex items-center justify-between gap-3 p-3.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: positive ? theme.color : '#FF4D5A' }}
                        />
                        <div className="min-w-0">
                          <p className="break-words text-sm font-medium text-sf-text">
                            {ev.note ?? attr?.name ?? 'Evento de XP'}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] tabular-nums text-sf-text-muted">
                            {attr?.name ?? 'Atributo'}
                            {ev.bonusPercent > 0
                              ? ` • base ${ev.baseXp} +${ev.bonusPercent}% bônus`
                              : ''}
                            {ev.levelAfter > ev.levelBefore
                              ? ` • Level Up! NV ${ev.levelAfter}`
                              : ev.levelAfter < ev.levelBefore
                                ? ` • Rebaixado p/ NV ${ev.levelAfter}`
                                : ''}
                          </p>
                        </div>
                      </div>
                      <span
                        className="shrink-0 font-mono text-sm font-bold tabular-nums"
                        style={{ color: positive ? theme.textColor : '#FF4D5A' }}
                      >
                        {positive ? `+${ev.deltaXp}` : ev.deltaXp} XP
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
