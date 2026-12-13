'use client';

import { useId } from 'react';

export interface DonutSegment {
  key: string;
  label: string;
  value: number;
  sharePct: number;
}

export const DONUT_COLORS = [
  '#f95738',
  '#f59e0b',
  '#141414',
  '#a8a29e',
  '#fcd34d',
  '#78716c',
  '#fdba74',
];

interface DonutChartProps {
  segments: DonutSegment[];
  centerValue: string;
  centerLabel: string;
}

const SIZE = 190;
const RADIUS = 68;
const STROKE = 26;
const GAP = 3;

/** Donut used by the "Sales by Category" panel. */
export function DonutChart({ segments, centerValue, centerLabel }: DonutChartProps) {
  const maskId = `donut-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const circumference = 2 * Math.PI * RADIUS;
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);

  let offset = 0;

  return (
    <div className="relative mx-auto" style={{ width: SIZE, height: SIZE }}>
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={centerLabel}>
        <defs>
          <mask id={maskId}>
            <rect width={SIZE} height={SIZE} fill="white" />
          </mask>
        </defs>
        <g mask={`url(#${maskId})`}>
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="#f5f5f4"
            strokeWidth={STROKE}
          />
          {total > 0 &&
            segments.map((segment, index) => {
              const length = (segment.sharePct / 100) * circumference;
              const visible = Math.max(length - GAP, 0);
              const element = (
                <circle
                  key={segment.key}
                  cx={SIZE / 2}
                  cy={SIZE / 2}
                  r={RADIUS}
                  fill="none"
                  stroke={DONUT_COLORS[index % DONUT_COLORS.length]}
                  strokeWidth={STROKE}
                  strokeDasharray={`${visible} ${Math.max(circumference - visible, 0)}`}
                  strokeDashoffset={-offset}
                  transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
                />
              );
              offset += length;
              return element;
            })}
        </g>
        <text
          x="50%"
          y="48%"
          textAnchor="middle"
          className="fill-neutral-900 text-[22px] font-bold"
          style={{ fontSize: 22, fontWeight: 700 }}
        >
          {centerValue}
        </text>
        <text
          x="50%"
          y="62%"
          textAnchor="middle"
          fill="#78716c"
          style={{ fontSize: 11, fontWeight: 500 }}
        >
          {centerLabel}
        </text>
      </svg>
    </div>
  );
}
