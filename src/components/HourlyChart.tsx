import { useState } from 'react';
import { formatTemp, getConditionInfo, type HourlyPoint, type TempUnit } from '../lib/weather';

interface HourlyChartProps {
  hourly: HourlyPoint[];
  unit: TempUnit;
}

export function HourlyChart({ hourly, unit }: HourlyChartProps) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  if (hourly.length === 0) return null;

  // Use 16 hours for an airy, legible desktop curve
  const points = hourly.slice(0, 16);
  const temps = points.map((p) => formatTemp(p.tempC, unit));
  const minTemp = Math.min(...temps);
  const maxTemp = Math.max(...temps);
  const span = Math.max(maxTemp - minTemp, 4);

  const width = 920;
  const height = 210;
  const padLeft = 28;
  const padRight = 28;
  const padTop = 36;
  const padBottom = 42;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const coords = points.map((p, idx) => {
    const t = temps[idx];
    const x = padLeft + (idx / Math.max(points.length - 1, 1)) * plotW;
    const y = padTop + (1 - (t - minTemp) / span) * plotH;
    return { x, y, t, point: p };
  });

  // Smooth cubic bezier path
  let linePath = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const cx = (p0.x + p1.x) / 2;
    linePath += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }

  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${padTop + plotH + 6} L ${
    coords[0].x
  } ${padTop + plotH + 6} Z`;

  const active = hoverIndex !== null ? coords[hoverIndex] : null;
  const activeCondition = active
    ? getConditionInfo(active.point.weatherCode, active.point.isDay)
    : null;

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3 min-h-[24px]">
        <div className="text-sm text-slate-600 tabular-nums">
          {active && activeCondition ? (
            <span className="inline-flex flex-wrap items-baseline gap-x-2">
              <span className="font-semibold text-slate-900">{active.point.hourLabel}</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="font-semibold text-blue-700">{active.t}°</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span>{activeCondition.label}</span>
              {active.point.precipitationProbability > 0 && (
                <>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span>{active.point.precipitationProbability}% precip</span>
                </>
              )}
            </span>
          ) : (
            <span>Hover or tap an hour to inspect temperature</span>
          )}
        </div>
        <span className="text-xs text-slate-500 tabular-nums">
          Range {minTemp}° – {maxTemp}°{unit}
        </span>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[600px] h-auto select-none"
          role="img"
          aria-label="Hourly temperature curve for the next 16 hours"
          onMouseLeave={() => setHoverIndex(null)}
        >
          <defs>
            <linearGradient id="tempAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#2563eb" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Subtle horizontal baseline */}
          <line
            x1={padLeft}
            y1={padTop + plotH + 6}
            x2={width - padRight}
            y2={padTop + plotH + 6}
            stroke="#e2e8f0"
            strokeWidth="1"
          />

          {/* Soft area & curve */}
          <path d={areaPath} fill="url(#tempAreaGrad)" />
          <path
            d={linePath}
            fill="none"
            stroke="#2563eb"
            strokeWidth="2.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Active vertical guide line */}
          {active && (
            <line
              x1={active.x}
              y1={padTop - 8}
              x2={active.x}
              y2={padTop + plotH + 6}
              stroke="#cbd5e1"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          )}

          {/* Data points, labels, and hit targets */}
          {coords.map((c, idx) => {
            const isHovered = hoverIndex === idx;
            const showTempLabel = isHovered || idx === 0 || idx % 3 === 0 || idx === coords.length - 1;
            const showTimeLabel = idx === 0 || idx % 2 === 0;
            const stepW = plotW / Math.max(coords.length - 1, 1);

            return (
              <g key={c.point.time}>
                {showTempLabel && (
                  <text
                    x={c.x}
                    y={c.y - 12}
                    textAnchor="middle"
                    className={`text-[12px] tabular-nums ${
                      isHovered ? 'fill-blue-700 font-semibold' : 'fill-slate-700 font-medium'
                    }`}
                  >
                    {c.t}°
                  </text>
                )}

                <circle
                  cx={c.x}
                  cy={c.y}
                  r={isHovered ? 5 : idx === 0 ? 4 : 0}
                  fill={isHovered || idx === 0 ? '#2563eb' : 'transparent'}
                  stroke="#ffffff"
                  strokeWidth={isHovered || idx === 0 ? 2 : 0}
                />

                {showTimeLabel && (
                  <text
                    x={c.x}
                    y={height - 14}
                    textAnchor="middle"
                    className={`text-[11px] tabular-nums ${
                      isHovered ? 'fill-slate-900 font-medium' : 'fill-slate-500'
                    }`}
                  >
                    {c.point.hourLabel}
                  </text>
                )}

                <rect
                  x={c.x - stepW / 2}
                  y={0}
                  width={stepW}
                  height={height}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseEnter={() => setHoverIndex(idx)}
                  onClick={() => setHoverIndex(idx)}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
