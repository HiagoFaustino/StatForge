import { Activity, Dumbbell, Lock } from 'lucide-react';

interface ModulePreviewCardProps {
  kind: 'workout' | 'run';
}

export function ModulePreviewCard({ kind }: ModulePreviewCardProps) {
  const isWorkout = kind === 'workout';
  const Icon = isWorkout ? Dumbbell : Activity;
  const accent = isWorkout ? '#FF4D5A' : '#22C55E';
  const softBg = isWorkout ? 'rgba(255, 77, 90, 0.12)' : 'rgba(34, 197, 94, 0.12)';

  return (
    <article
      data-testid={`preview-card-${kind}`}
      className="rounded-[16px] border border-dashed border-sf-border-strong bg-sf-surface/90 p-4"
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className="flex h-10 w-10 items-center justify-center rounded-[10px]"
          style={{ backgroundColor: softBg, color: accent }}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-sf-disciplina-violet/40 bg-sf-disciplina-violet/15 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-sf-disciplina-violet-text">
          <Lock className="h-3 w-3" aria-hidden="true" />
          Em breve — Marco 2
        </span>
      </div>
      <h3 className="mt-3 text-[15px] font-bold text-sf-text">
        {isWorkout ? 'Academia / Treino' : 'Corrida'}
      </h3>
      <p className="mt-1 text-xs leading-relaxed text-sf-text-secondary">
        {isWorkout
          ? 'Cadastro de treinos, carga em kg/reps e tabela de evolução integrada automaticamente ao atributo Força e à meta mínima da Disciplina.'
          : 'Registro de distância, tempo/pace, meta mínima e tabela de evolução integrada automaticamente ao atributo Energia e à meta mínima da Disciplina.'}
      </p>
    </article>
  );
}
