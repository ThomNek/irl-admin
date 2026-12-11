'use client';

import React, { useState } from 'react';
import { Activity } from 'lucide-react';

interface HourlyPoint {
  hour: string;
  valid: number;
  blocked: number;
}

const DATA_24H: HourlyPoint[] = [
  { hour: '06:00', valid: 140, blocked: 6 },
  { hour: '08:00', valid: 310, blocked: 14 },
  { hour: '10:00', valid: 520, blocked: 22 },
  { hour: '12:00', valid: 440, blocked: 19 },
  { hour: '14:00', valid: 680, blocked: 31 },
  { hour: '16:00', valid: 920, blocked: 46 },
  { hour: '18:00', valid: 1180, blocked: 58 },
  { hour: '20:00', valid: 960, blocked: 39 },
  { hour: '22:00', valid: 540, blocked: 18 },
];

export const CheckinLineChart: React.FC = () => {
  const [hoveredIdx, setHoveredIdx] = useState<number>(6); // Default focus peak 18:00

  const width = 680;
  const height = 165;
  const padLeft = 36;
  const padRight = 16;
  const padTop = 14;
  const padBottom = 24;

  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;
  const maxVal = 1300;

  const getX = (idx: number) => padLeft + (idx / (DATA_24H.length - 1)) * innerW;
  const getY = (val: number) => padTop + innerH - (val / maxVal) * innerH;

  const validPoints = DATA_24H.map((d, i) => `${getX(i)},${getY(d.valid)}`).join(' ');
  // Scale blocked x8 visually for readable comparison while displaying true values in tooltip
  const blockedPoints = DATA_24H.map((d, i) => `${getX(i)},${getY(d.blocked * 8)}`).join(' ');

  const areaPath = `M ${getX(0)},${padTop + innerH} L ${DATA_24H.map(
    (d, i) => `${getX(i)},${getY(d.valid)}`
  ).join(' L ')} L ${getX(DATA_24H.length - 1)},${padTop + innerH} Z`;

  const activePoint = DATA_24H[hoveredIdx];

  return (
    <section className="surface-panel">
      <div className="panel-header">
        <h2 className="panel-title" style={{ fontSize: '14.5px' }}>Lưu lượng Check-in (24H)</h2>

        <div className="flex items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
            <span className="w-2.5 h-0.5 bg-blue-600 inline-block" />
            <span>Hợp lệ</span>
            <strong className="tabular-nums text-[var(--text-primary)]">{activePoint.valid}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
            <span className="w-2.5 h-0.5 bg-red-600 inline-block" />
            <span>Bị chặn</span>
            <strong className="tabular-nums text-red-600">{activePoint.blocked}</strong>
          </span>
          <span className="text-[11px] font-medium text-[var(--text-muted)] tabular-nums border border-[var(--border-color)] rounded px-2 py-0.5 bg-[var(--bg-page)]">
            Khung {activePoint.hour}
          </span>
        </div>
      </div>

      <div className="p-3">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block"
          role="img"
          aria-label="Biểu đồ lưu lượng Check-in và xác thực kép 24H"
        >
          <defs>
            <linearGradient id="validAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#2563eb" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Hairline Grid */}
          {[0, 400, 800, 1200].map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="var(--border-color)"
                  strokeWidth="1"
                  strokeDasharray={tick === 0 ? undefined : '3 3'}
                />
                <text
                  x={padLeft - 6}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="10"
                  fill="var(--text-light)"
                  className="tabular-nums"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Subtle Area Fill under Valid Line */}
          <path d={areaPath} fill="url(#validAreaGrad)" />

          {/* Valid Line (Indigo/Blue) */}
          <polyline
            fill="none"
            stroke="#2563eb"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={validPoints}
          />

          {/* Blocked GPS Spoofing Line (Red Dashed) */}
          <polyline
            fill="none"
            stroke="#dc2626"
            strokeWidth="1.75"
            strokeDasharray="4 3"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={blockedPoints}
          />

          {/* Interactive Hover Guide & Nodes */}
          {DATA_24H.map((d, idx) => {
            const x = getX(idx);
            const yValid = getY(d.valid);
            const yBlocked = getY(d.blocked * 8);
            const isActive = hoveredIdx === idx;
            const colWidth = innerW / DATA_24H.length;

            return (
              <g
                key={d.hour}
                onMouseEnter={() => setHoveredIdx(idx)}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={x - colWidth / 2}
                  y={padTop}
                  width={colWidth}
                  height={innerH}
                  fill="transparent"
                />

                {isActive && (
                  <line
                    x1={x}
                    y1={padTop}
                    x2={x}
                    y2={padTop + innerH}
                    stroke="var(--border-strong)"
                    strokeWidth="1"
                  />
                )}

                <circle
                  cx={x}
                  cy={yValid}
                  r={isActive ? 4 : 2.5}
                  fill={isActive ? '#2563eb' : 'var(--bg-card)'}
                  stroke="#2563eb"
                  strokeWidth="1.75"
                />

                <circle
                  cx={x}
                  cy={yBlocked}
                  r={isActive ? 3.5 : 2}
                  fill={isActive ? '#dc2626' : 'var(--bg-card)'}
                  stroke="#dc2626"
                  strokeWidth="1.5"
                />

                <text
                  x={x}
                  y={height - 6}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight={isActive ? 600 : 400}
                  fill={isActive ? 'var(--text-primary)' : 'var(--text-light)'}
                  className="tabular-nums"
                >
                  {d.hour}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Compact Footer Summary */}
        <div className="mt-2 pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[var(--text-muted)]">
          <span>
            Cao điểm hôm nay:{' '}
            <strong className="text-[var(--text-primary)] tabular-nums">17:30 – 19:30 (1,840 lượt)</strong>
          </span>
          <span>
            Tỷ lệ chặn giả lập GPS:{' '}
            <strong className="text-red-600 tabular-nums">4.3% (253 ca tự động chặn)</strong>
          </span>
        </div>
      </div>
    </section>
  );
};
