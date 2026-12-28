import { useMemo } from 'react';
import { buildDiamondChartData, type Attribute } from '../../core';

interface AttributeDiamondChartProps {
  attributes: Attribute[];
}

const CX = 200;
const CY = 148;
const RADIUS = 74;
const GRID_LEVELS = [0.33, 0.66, 1.0] as const;

function shortenLabel(name: string, maxLen: number): string {
  const upper = name.toUpperCase();
  if (upper.length <= maxLen) return upper;
  return `${upper.slice(0, maxLen - 1)}…`;
}

export function AttributeDiamondChart({ attributes }: AttributeDiamondChartProps) {
  const data = useMemo(() => buildDiamondChartData(attributes), [attributes]);
  const n = data.axisCount;

  if (n < 2) {
    return null;
  }

  const toCoords = (angleRad: number, scale: number) => ({
    x: CX + Math.cos(angleRad) * RADIUS * scale,
    y: CY + Math.sin(angleRad) * RADIUS * scale,
  });

  const valuePolygonPoints = data.axes
    .map((axis) => {
      const pt = toCoords(axis.angleRad, axis.normalized);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  const useCompactLabels = n > 6;

  return (
    <div
      data-testid="attribute-diamond-chart"
      data-axis-count={n}
      className="flex flex-col items-center overflow-hidden"
    >
      <svg
        viewBox="0 0 400 296"
        className="h-auto w-full max-w-[380px]"
        role="img"
        aria-label={`Radar de ${n} atributos: ${data.axes
          .map((a) => `${a.name} nível ${a.level}`)
          .join(', ')}`}
      >
        <defs>
          <linearGradient id="sf-diamond-fill" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.34" />
            <stop offset="50%" stopColor="#A855F7" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#FACC15" stopOpacity="0.34" />
          </linearGradient>
          <linearGradient id="sf-diamond-stroke" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FF4D5A" />
            <stop offset="35%" stopColor="#22D3EE" />
            <stop offset="70%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#22C55E" />
          </linearGradient>
        </defs>

        {/* Concentric N-gons */}
        {GRID_LEVELS.map((scale) => {
          const pts = data.axes
            .map((a) => {
              const p = toCoords(a.angleRad, scale);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(' ');
          return (
            <polygon
              key={scale}
              points={pts}
              fill="none"
              stroke="#243044"
              strokeWidth={scale === 1 ? 1.5 : 1}
              strokeDasharray={scale === 1 ? undefined : '3 3'}
            />
          );
        })}

        {/* Axis spokes */}
        {data.axes.map((axis) => {
          const outer = toCoords(axis.angleRad, 1);
          return (
            <line
              key={`line-${axis.id}`}
              x1={CX}
              y1={CY}
              x2={outer.x}
              y2={outer.y}
              stroke="#243044"
              strokeWidth={1}
            />
          );
        })}

        {/* Filled polygon */}
        <polygon
          points={valuePolygonPoints}
          fill="url(#sf-diamond-fill)"
          stroke="url(#sf-diamond-stroke)"
          strokeWidth={2.2}
          strokeLinejoin="round"
        />

        {/* Vertex dots */}
        {data.axes.map((axis) => {
          const pt = toCoords(axis.angleRad, axis.normalized);
          return (
            <g key={`dot-${axis.id}`}>
              <circle cx={pt.x} cy={pt.y} r={5.5} fill={axis.colorHex} fillOpacity={0.28} />
              <circle
                cx={pt.x}
                cy={pt.y}
                r={3.5}
                fill={axis.colorHex}
                stroke="#0D111A"
                strokeWidth={1.2}
              />
            </g>
          );
        })}

        {/* Dynamic N-axis labels */}
        {data.axes.map((axis) => {
          const cos = Math.cos(axis.angleRad);
          const sin = Math.sin(axis.angleRad);
          const labelR = RADIUS + (Math.abs(sin) > 0.75 ? 24 : 18);
          const lx = CX + cos * labelR;
          const ly = CY + sin * labelR + (sin < -0.7 ? -6 : sin > 0.7 ? 6 : 0);
          const anchor = cos > 0.25 ? 'start' : cos < -0.25 ? 'end' : 'middle';
          const displayName = useCompactLabels
            ? shortenLabel(axis.name, 7)
            : shortenLabel(axis.name, 13);

          return (
            <g key={`label-${axis.id}`} textAnchor={anchor}>
              <text
                x={lx}
                y={ly}
                fill={axis.colorHex}
                fontSize={useCompactLabels ? '9.5' : '10.5'}
                fontWeight="700"
                fontFamily="JetBrains Mono, ui-monospace, monospace"
              >
                {displayName}
              </text>
              <text
                x={lx}
                y={ly + 13}
                fill="#F1F5F9"
                fontSize="10.5"
                fontWeight="700"
                fontFamily="JetBrains Mono, ui-monospace, monospace"
              >
                NV {String(axis.level).padStart(2, '0')}
                {!useCompactLabels ? ` · ${axis.totalXp} XP` : ''}
              </text>
            </g>
          );
        })}
      </svg>

      {useCompactLabels && (
        <div className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1 text-[10px] font-mono">
          {data.axes.map((axis) => (
            <span key={`legend-${axis.id}`} className="inline-flex items-center gap-1 text-sf-text-secondary">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: axis.colorHex }}
              />
              {axis.name}: NV {String(axis.level).padStart(2, '0')} ({axis.totalXp} XP)
            </span>
          ))}
        </div>
      )}

      <p className="mt-1 font-mono text-[10px] text-sf-text-muted">
        {n} eixos · Escala dinâmica: NV 01 → NV {String(data.maxScaleLevel).padStart(2, '0')}
      </p>
    </div>
  );
}
