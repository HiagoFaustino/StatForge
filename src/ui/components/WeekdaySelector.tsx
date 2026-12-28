import type { DayOfWeek } from '../../core';
import { WEEKDAY_OPTIONS } from '../utils/date';

interface WeekdaySelectorProps {
  value: DayOfWeek[];
  onChange: (days: DayOfWeek[]) => void;
  accentColor?: string;
  error?: string | null;
}

export function WeekdaySelector({
  value,
  onChange,
  accentColor = '#22D3EE',
  error,
}: WeekdaySelectorProps) {
  const toggleDay = (day: DayOfWeek) => {
    if (value.includes(day)) {
      onChange(value.filter((d) => d !== day));
    } else {
      onChange([...value, day].sort((a, b) => a - b));
    }
  };

  return (
    <div>
      <div className="grid grid-cols-7 gap-1" role="group" aria-label="Dias da semana">
        {WEEKDAY_OPTIONS.map((day) => {
          const selected = value.includes(day.value);
          return (
            <button
              key={day.value}
              type="button"
              data-testid={`weekday-btn-${day.value}`}
              aria-label={day.label}
              aria-pressed={selected}
              onClick={() => toggleDay(day.value)}
              className="flex min-h-[44px] w-full items-center justify-center rounded-[8px] border font-mono text-xs font-bold transition-colors"
              style={{
                borderColor: selected ? accentColor : 'var(--sf-border-subtle)',
                backgroundColor: selected ? `${accentColor}24` : 'var(--sf-bg-void)',
                color: selected ? 'var(--sf-text-primary)' : 'var(--sf-text-secondary)',
              }}
            >
              {day.short}
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onChange([0, 1, 2, 3, 4, 5, 6])}
          className="min-h-[36px] rounded-[8px] border border-sf-border bg-sf-elevated px-2.5 text-xs font-medium text-sf-text-secondary transition-colors hover:border-sf-border-strong hover:text-sf-text"
        >
          Todos
        </button>
        <button
          type="button"
          onClick={() => onChange([1, 2, 3, 4, 5])}
          className="min-h-[36px] rounded-[8px] border border-sf-border bg-sf-elevated px-2.5 text-xs font-medium text-sf-text-secondary transition-colors hover:border-sf-border-strong hover:text-sf-text"
        >
          Seg–Sex
        </button>
        <button
          type="button"
          onClick={() => onChange([0, 6])}
          className="min-h-[36px] rounded-[8px] border border-sf-border bg-sf-elevated px-2.5 text-xs font-medium text-sf-text-secondary transition-colors hover:border-sf-border-strong hover:text-sf-text"
        >
          Fim de semana
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-sf-forca">
          {error}
        </p>
      )}
    </div>
  );
}
