import React, { useState } from 'react';
import { PriceHistoryItem } from '../types';

interface PriceHistoryChartProps {
  history: PriceHistoryItem[];
  merchant: string;
}

export default function PriceHistoryChart({ history, merchant }: PriceHistoryChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!history || history.length < 1) {
    return (
      <div className="h-32 flex items-center justify-center bg-[#161619] rounded-sm border border-dashed border-zinc-800">
        <p className="text-xs text-zinc-500 font-mono">NO CHARGE HISTORY RECORDED</p>
      </div>
    );
  }

  // Sort history chronologically
  const sortedHistory = [...history].sort((a, b) => a.date.localeCompare(b.date));

  const prices = sortedHistory.map((h) => h.amount);
  const minPrice = Math.min(...prices) * 0.95;
  const maxPrice = Math.max(...prices) * 1.05;
  const priceRange = maxPrice - minPrice || 1;

  const width = 400;
  const height = 140;
  const paddingX = 30;
  const paddingY = 20;

  // Calculate coordinates for points
  const points = sortedHistory.map((item, idx) => {
    const x = paddingX + (idx / (sortedHistory.length - 1 || 1)) * (width - paddingX * 2);
    const y = height - paddingY - ((item.amount - minPrice) / priceRange) * (height - paddingY * 2);
    return { x, y, item, idx };
  });

  // Create SVG path string
  let pathD = "";
  if (points.length > 0) {
    pathD = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      pathD += ` L ${points[i].x} ${points[i].y}`;
    }
  }

  // Create area path string for gradient fill
  const areaD = points.length > 0
    ? `${pathD} L ${points[points.length - 1].x} ${height - paddingY} L ${points[0].x} ${height - paddingY} Z`
    : "";

  const formatShortDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).toUpperCase();
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="bg-[#161619] p-4 rounded-sm border border-zinc-800 font-sans">
      <div className="flex justify-between items-center mb-3">
        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 font-mono">Price History Log</span>
        <span className="text-[10px] font-mono text-zinc-400">
          DELTA: ${Math.min(...prices).toFixed(2)} – ${Math.max(...prices).toFixed(2)}
        </span>
      </div>

      <div className="relative w-full overflow-hidden text-zinc-400" id="price-history-chart-container">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
          <defs>
            <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d97706" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#d97706" stopOpacity="0.00" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          <line x1={paddingX} y1={paddingY} x2={width - paddingX} y2={paddingY} stroke="#27272a" strokeDasharray="2 2" strokeWidth="0.5" />
          <line x1={paddingX} y1={height / 2} x2={width - paddingX} y2={height / 2} stroke="#27272a" strokeDasharray="2 2" strokeWidth="0.5" />
          <line x1={paddingX} y1={height - paddingY} x2={width - paddingX} y2={height - paddingY} stroke="#3f3f46" strokeWidth="0.5" />

          {/* Area Fill */}
          {areaD && <path d={areaD} fill="url(#chartGradient)" />}

          {/* Stroke Line */}
          {pathD && (
            <path
              d={pathD}
              fill="none"
              stroke="#d97706"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Point markers & Interactive areas */}
          {points.map((pt) => {
            const isHovered = hoveredIdx === pt.idx;
            const isPriceHike = pt.idx > 0 && pt.item.amount > sortedHistory[pt.idx - 1].amount;

            return (
              <g key={pt.idx}>
                {/* Visual Circle */}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 4.5 : isPriceHike ? 3.5 : 2.5}
                  fill={isPriceHike ? '#d97706' : '#161619'}
                  stroke={isPriceHike ? '#d97706' : '#a1a1aa'}
                  strokeWidth={isHovered ? 2 : 1}
                  className="transition-all duration-150 cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(pt.idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
                
                {/* Pulse ring for Price Hikes */}
                {isPriceHike && !isHovered && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={7}
                    fill="none"
                    stroke="#d97706"
                    strokeWidth="0.5"
                    strokeOpacity="0.5"
                    className="animate-pulse"
                  />
                )}

                {/* Invisible larger hover zone */}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={15}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(pt.idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              </g>
            );
          })}
        </svg>

        {/* Hover Tooltip Overlay */}
        {hoveredIdx !== null && points[hoveredIdx] && (
          <div
            className="absolute bg-[#121214] text-[#f4f4f6] px-2.5 py-1.5 rounded-sm text-[10px] font-mono shadow-md pointer-events-none flex flex-col gap-0.5 border border-zinc-800 transition-all duration-150"
            style={{
              left: `${(points[hoveredIdx].x / width) * 100}%`,
              top: `${(points[hoveredIdx].y / height) * 100 - 45}%`,
              transform: 'translateX(-50%)',
            }}
          >
            <span className="text-[9px] text-zinc-500 uppercase">
              {formatShortDate(points[hoveredIdx].item.date)}
            </span>
            <span className="text-xs font-bold text-[#d97706]">
              ${points[hoveredIdx].item.amount.toFixed(2)}
            </span>
          </div>
        )}
      </div>

      <div className="flex justify-between text-[9px] text-zinc-500 font-mono mt-2 px-1">
        <span>{formatShortDate(sortedHistory[0]?.date)}</span>
        {sortedHistory.length > 2 && (
          <span>{formatShortDate(sortedHistory[Math.floor(sortedHistory.length / 2)]?.date)}</span>
        )}
        <span>{formatShortDate(sortedHistory[sortedHistory.length - 1]?.date)}</span>
      </div>
    </div>
  );
}
