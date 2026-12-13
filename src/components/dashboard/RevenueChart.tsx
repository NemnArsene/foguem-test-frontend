'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { formatCompact, formatCurrency, formatDayLabel } from '@/lib/format';
import type { RevenuePoint } from '@/models';

interface RevenueChartProps {
  points: RevenuePoint[];
  metric: 'revenue' | 'orders';
}

const PADDING = { top: 18, right: 14, bottom: 30, left: 54 };
const HEIGHT = 268;

function niceMax(value: number): number {
  if (value <= 0) return 1;
  const exponent = Math.floor(Math.log10(value));
  const base = 10 ** exponent;
  const fraction = value / base;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return nice * base;
}

/** Catmull-Rom style spline so the curve reads like the reference design. */
function smoothPath(points: [number, number][], minY: number, maxY: number): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M${points[0][0]},${points[0][1]}`;
  // Keep the control points inside the plot area: a flat series followed by a
  // spike would otherwise overshoot below the baseline.
  const clamp = (value: number) => Math.min(Math.max(value, minY), maxY);
  let path = `M${points[0][0]},${points[0][1]}`;
  const tension = 0.2;
  for (let index = 0; index < points.length - 1; index++) {
    const previous = points[index - 1] ?? points[index];
    const current = points[index];
    const next = points[index + 1];
    const after = points[index + 2] ?? next;
    const control1X = current[0] + (next[0] - previous[0]) * tension;
    const control1Y = clamp(current[1] + (next[1] - previous[1]) * tension);
    const control2X = next[0] - (after[0] - current[0]) * tension;
    const control2Y = clamp(next[1] - (after[1] - current[1]) * tension);
    path += ` C${control1X.toFixed(2)},${control1Y.toFixed(2)} ${control2X.toFixed(2)},${control2Y.toFixed(2)} ${next[0].toFixed(2)},${next[1].toFixed(2)}`;
  }
  return path;
}

/** "Revenue Overview" area chart with hover tooltip. */
export function RevenueChart({ points, metric }: RevenueChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const gradientId = `rev-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [width, setWidth] = useState(760);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const observer = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect.width ?? 0;
      if (next > 0) setWidth(next);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const values = points.map((point) => (metric === 'revenue' ? point.revenue : point.orders));
  const max = niceMax(Math.max(...values, 0));
  const plotWidth = Math.max(width - PADDING.left - PADDING.right, 1);
  const plotHeight = HEIGHT - PADDING.top - PADDING.bottom;

  const xAt = (index: number) =>
    PADDING.left + (points.length <= 1 ? plotWidth / 2 : (index / (points.length - 1)) * plotWidth);
  const yAt = (value: number) => PADDING.top + plotHeight - (value / max) * plotHeight;

  const coordinates = values.map((value, index) => [xAt(index), yAt(value)] as [number, number]);
  const linePath = smoothPath(coordinates, PADDING.top, PADDING.top + plotHeight);
  const areaPath = coordinates.length
    ? `${linePath} L${coordinates[coordinates.length - 1][0].toFixed(2)},${(PADDING.top + plotHeight).toFixed(2)} L${coordinates[0][0].toFixed(2)},${(PADDING.top + plotHeight).toFixed(2)} Z`
    : '';

  const gridLines = [0, 1, 2, 3, 4];
  const labelEvery = Math.max(1, Math.ceil(points.length / 6));

  const hovered = hoverIndex != null ? points[hoverIndex] : null;
  const hoveredValue = hovered ? (metric === 'revenue' ? hovered.revenue : hovered.orders) : 0;

  return (
    <div ref={containerRef} className="relative w-full">
      {points.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-sm text-stone-400">
          No data for this period.
        </div>
      ) : (
        <svg
          width={width}
          height={HEIGHT}
          viewBox={`0 0 ${width} ${HEIGHT}`}
          className="block w-full"
          onMouseLeave={() => setHoverIndex(null)}
          onMouseMove={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            const relative = event.clientX - rect.left - PADDING.left;
            const step = points.length <= 1 ? plotWidth : plotWidth / (points.length - 1);
            const index = Math.round(relative / step);
            setHoverIndex(Math.max(0, Math.min(points.length - 1, index)));
          }}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f95738" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#f95738" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {gridLines.map((line) => {
            const y = PADDING.top + (plotHeight / 4) * line;
            const value = max - (max / 4) * line;
            return (
              <g key={line}>
                <line
                  x1={PADDING.left}
                  x2={width - PADDING.right}
                  y1={y}
                  y2={y}
                  stroke="#e7e5e4"
                  strokeDasharray={line === 4 ? '0' : '3 5'}
                />
                <text
                  x={PADDING.left - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-stone-400 text-[11px]"
                >
                  {metric === 'revenue' ? formatCompact(value) : Math.round(value)}
                </text>
              </g>
            );
          })}

          {points.map((point, index) =>
            index % labelEvery === 0 || index === points.length - 1 ? (
              <text
                key={point.date}
                x={index === 0 ? PADDING.left : index === points.length - 1 ? width - PADDING.right : xAt(index)}
                y={HEIGHT - 8}
                textAnchor={index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle'}
                className="fill-stone-400 text-[11px]"
              >
                {formatDayLabel(point.date)}
              </text>
            ) : null,
          )}

          <path d={areaPath} fill={`url(#${gradientId})`} />
          <path
            d={linePath}
            fill="none"
            stroke="#f95738"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {hovered && hoverIndex != null && (
            <g>
              <line
                x1={xAt(hoverIndex)}
                x2={xAt(hoverIndex)}
                y1={PADDING.top}
                y2={PADDING.top + plotHeight}
                stroke="#a8a29e"
                strokeDasharray="3 4"
              />
              <circle
                cx={xAt(hoverIndex)}
                cy={yAt(hoveredValue)}
                r="5"
                fill="#ffffff"
                stroke="#f95738"
                strokeWidth="3"
              />
            </g>
          )}
        </svg>
      )}

      {hovered && hoverIndex != null && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-[#141414] px-3 py-2 text-xs text-white shadow-xl"
          style={{
            left: Math.min(Math.max(xAt(hoverIndex), 80), Math.max(width - 80, 80)),
            top: yAt(hoveredValue) - 12,
          }}
        >
          <p className="font-semibold">{formatDayLabel(hovered.date)}</p>
          <p className="mt-0.5 text-stone-300">
            {metric === 'revenue' ? formatCurrency(hovered.revenue) : `${hovered.orders} order(s)`}
          </p>
          <p className="text-stone-400">
            {metric === 'revenue' ? `${hovered.orders} order(s)` : formatCurrency(hovered.revenue)}
          </p>
        </div>
      )}
    </div>
  );
}
