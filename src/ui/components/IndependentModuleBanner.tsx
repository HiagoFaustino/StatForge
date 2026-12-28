import { Info } from 'lucide-react';

export function IndependentModuleBanner({ moduleName }: { moduleName: 'Academia' | 'Corrida' }) {
  return (
    <div
      data-testid={`independent-banner-${moduleName === 'Academia' ? 'workout' : 'run'}`}
      className="flex items-start gap-2.5 rounded-[12px] border border-sf-border border-l-2 border-l-sf-inteligencia bg-sf-surface px-3.5 py-2.5 text-xs leading-relaxed text-sf-text-secondary"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-sf-inteligencia" aria-hidden="true" />
      <p>
        <strong className="text-sf-text">{moduleName} — registro independente:</strong> serve apenas
        para organização pessoal e evolução. Não gera XP, não conclui metas diárias e não altera o
        streak de Disciplina.
      </p>
    </div>
  );
}
