import { useEffect, useState } from 'react';
import { Loader2, Trash2, X } from 'lucide-react';
import {
  ALLOWED_ATTRIBUTE_COLORS,
  ALLOWED_ATTRIBUTE_ICONS,
  type Attribute,
} from '../../core';
import { buildThemeFromColorAndIcon, getAttributeIconComponent } from '../utils/attributes';

interface AttributeFormModalProps {
  open: boolean;
  editingAttribute: Attribute | null;
  canDelete: boolean;
  onClose: () => void;
  onSave: (payload: { name: string; colorHex: string; icon: string }) => Promise<void>;
  onDelete?: (attributeId: string) => Promise<void>;
}

export function AttributeFormModal({
  open,
  editingAttribute,
  canDelete,
  onClose,
  onSave,
  onDelete,
}: AttributeFormModalProps) {
  const [name, setName] = useState('');
  const [colorHex, setColorHex] = useState(ALLOWED_ATTRIBUTE_COLORS[0]);
  const [icon, setIcon] = useState(ALLOWED_ATTRIBUTE_ICONS[0]);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setConfirmDelete(false);
    if (editingAttribute) {
      setName(editingAttribute.name);
      setColorHex(editingAttribute.colorHex);
      setIcon(editingAttribute.icon);
    } else {
      setName('');
      setColorHex('#F97316');
      setIcon('heart');
    }
  }, [open, editingAttribute]);

  if (!open) return null;

  const previewTheme = buildThemeFromColorAndIcon(colorHex, icon);
  const PreviewIcon = previewTheme.icon;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 24) {
      setError('O nome deve ter entre 2 e 24 caracteres.');
      return;
    }
    setSaving(true);
    try {
      await onSave({ name: trimmed, colorHex, icon });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar atributo.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingAttribute || !onDelete || !canDelete) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setSaving(true);
    try {
      await onDelete(editingAttribute.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir atributo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-sf-void/75 backdrop-blur-sm md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="attr-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[20px] border border-sf-border-strong bg-sf-surface shadow-sf-card md:max-w-[460px] md:rounded-[16px]">
        <div className="flex justify-center pt-2.5 md:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-sf-border-strong" />
        </div>

        <div className="flex items-center justify-between border-b border-sf-border px-4 py-3 sm:px-5">
          <h2 id="attr-modal-title" className="text-base font-bold text-sf-text">
            {editingAttribute ? 'Editar Atributo' : 'Novo Atributo'}
          </h2>
          <button
            type="button"
            aria-label="Fechar modal"
            disabled={saving}
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-[10px] text-sf-text-secondary hover:bg-sf-elevated hover:text-sf-text"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-y-auto">
          <div className="space-y-4 px-4 py-4 sm:px-5">
            {error && (
              <div
                role="alert"
                className="rounded-[10px] border border-sf-forca/50 bg-sf-forca/10 px-3 py-2 text-xs font-medium text-sf-forca"
              >
                {error}
              </div>
            )}

            {/* Live Preview */}
            <div
              className="flex items-center justify-between rounded-[14px] border bg-sf-void/60 px-3.5 py-3"
              style={{ borderColor: previewTheme.borderColor }}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-[10px]"
                  style={{ backgroundColor: previewTheme.softBg, color: previewTheme.color }}
                >
                  <PreviewIcon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-sf-text">
                  {name.trim() || 'Prévia'}
                </span>
              </div>
              <span
                className="font-mono text-xs font-bold tabular-nums"
                style={{ color: previewTheme.textColor }}
              >
                NV 01
              </span>
            </div>

            {/* Name */}
            <div>
              <label
                htmlFor="attr-name-input"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-sf-text-secondary"
              >
                Nome do atributo (2–24 caracteres)
              </label>
              <input
                id="attr-name-input"
                data-testid="attr-name-input"
                type="text"
                maxLength={24}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Carisma, Finanças, Foco..."
                className="min-h-[44px] w-full rounded-[12px] border border-sf-border bg-sf-void px-3.5 text-sm text-sf-text placeholder:text-sf-text-muted focus:border-sf-inteligencia focus:outline-none"
              />
            </div>

            {/* Color Swatches */}
            <div>
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-sf-text-secondary">
                Cor neon
              </span>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                {ALLOWED_ATTRIBUTE_COLORS.map((hex) => {
                  const selected = colorHex.toUpperCase() === hex.toUpperCase();
                  return (
                    <button
                      key={hex}
                      type="button"
                      data-testid={`attr-color-${hex.replace('#', '')}`}
                      aria-label={`Cor ${hex}`}
                      aria-pressed={selected}
                      onClick={() => setColorHex(hex)}
                      className={`flex min-h-[44px] items-center justify-center rounded-[10px] border transition-transform ${
                        selected ? 'border-sf-text ring-2 ring-sf-text/40' : 'border-sf-border'
                      }`}
                      style={{ backgroundColor: `${hex}22` }}
                    >
                      <span
                        className="h-5 w-5 rounded-full"
                        style={{ backgroundColor: hex }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Icon picker */}
            <div>
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-sf-text-secondary">
                Ícone
              </span>
              <div className="grid grid-cols-6 gap-1.5">
                {ALLOWED_ATTRIBUTE_ICONS.map((iconKey) => {
                  const IconComp = getAttributeIconComponent(iconKey);
                  const selected = icon === iconKey;
                  return (
                    <button
                      key={iconKey}
                      type="button"
                      data-testid={`attr-icon-${iconKey}`}
                      aria-label={`Ícone ${iconKey}`}
                      aria-pressed={selected}
                      onClick={() => setIcon(iconKey)}
                      className="flex min-h-[44px] items-center justify-center rounded-[10px] border transition-colors"
                      style={{
                        borderColor: selected ? colorHex : 'var(--sf-border-subtle)',
                        backgroundColor: selected ? `${colorHex}22` : 'var(--sf-bg-void)',
                        color: selected ? colorHex : 'var(--sf-text-secondary)',
                      }}
                    >
                      <IconComp className="h-5 w-5" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </div>

            {editingAttribute && canDelete && (
              <p className="text-[11px] text-sf-text-muted">
                Atenção: excluir este atributo remove as metas vinculadas a ele.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sf-border bg-sf-surface px-4 py-3 sm:px-5">
            {editingAttribute && onDelete && canDelete ? (
              <button
                type="button"
                data-testid="attr-delete-btn"
                disabled={saving}
                onClick={() => void handleDelete()}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border px-3 text-xs font-semibold transition-colors ${
                  confirmDelete
                    ? 'border-sf-forca bg-sf-forca text-sf-void'
                    : 'border-sf-forca/45 bg-sf-forca/10 text-sf-forca hover:bg-sf-forca/20'
                }`}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>{confirmDelete ? 'Confirmar exclusão' : 'Excluir'}</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="min-h-[44px] rounded-[12px] border border-sf-border-strong bg-sf-elevated px-4 text-sm font-semibold text-sf-text"
              >
                Cancelar
              </button>
              <button
                type="submit"
                data-testid="attr-save-btn"
                disabled={saving}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[12px] bg-sf-inteligencia px-4 text-sm font-bold text-sf-void disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{saving ? 'Salvando...' : 'Salvar atributo'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
