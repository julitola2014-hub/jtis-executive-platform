import React, { useState, useId } from 'react';

export interface SparklinePoint {
  label: string;
  value: number;
  formattedValue?: string;
  note?: string;
}

export interface SparklineProps {
  data: number[] | SparklinePoint[];
  color?: string;
  fillColor?: string;
  height?: number;
  width?: number | string;
  strokeWidth?: number;
  showArea?: boolean;
  showEndpointDot?: boolean;
  showMinMaxDots?: boolean;
  showTooltip?: boolean;
  valueFormatter?: (val: number) => string;
  className?: string;
  ariaLabel?: string;
}

export const Sparkline: React.FC<SparklineProps> = ({
  data,
  color = '#4f46e5', // indigo-600 default
  fillColor,
  height = 36,
  width = '100%',
  strokeWidth = 2,
  showArea = true,
  showEndpointDot = true,
  showMinMaxDots = false,
  showTooltip = true,
  valueFormatter = (v) => `${v.toFixed(1)}%`,
  className = '',
  ariaLabel = 'Performance trajectory sparkline',
}) => {
  const gradientId = useId();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // Normalize points
  const points: SparklinePoint[] = data.map((item, idx) => {
    if (typeof item === 'number') {
      return {
        label: `Point ${idx + 1}`,
        value: item,
        formattedValue: valueFormatter(item),
      };
    }
    return {
      ...item,
      formattedValue: item.formattedValue || valueFormatter(item.value),
    };
  });

  if (points.length < 2) {
    return (
      <div className={`h-[${height}px] flex items-center justify-center text-[10px] text-slate-400 ${className}`}>
        Insufficient trajectory data
      </div>
    );
  }

  const values = points.map((p) => p.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const valRange = maxVal === minVal ? 1 : maxVal - minVal;

  // ViewBox dimensions
  const vbWidth = 140;
  const vbHeight = 44;
  const paddingX = 4;
  const paddingY = 6;
  const usableW = vbWidth - paddingX * 2;
  const usableH = vbHeight - paddingY * 2;

  // Generate coordinates
  const coords = points.map((p, idx) => {
    const x = paddingX + (idx / (points.length - 1)) * usableW;
    const normalizedY = (p.value - minVal) / valRange;
    const y = vbHeight - paddingY - normalizedY * usableH;
    return { x, y, point: p, index: idx };
  });

  // Build SVG path using smooth monotonic cubic bezier
  const buildSmoothPath = () => {
    if (coords.length === 0) return '';
    let d = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;

    for (let i = 0; i < coords.length - 1; i++) {
      const curr = coords[i];
      const next = coords[i + 1];
      const cpX1 = curr.x + (next.x - curr.x) / 2;
      const cpY1 = curr.y;
      const cpX2 = curr.x + (next.x - curr.x) / 2;
      const cpY2 = next.y;
      d += ` C ${cpX1.toFixed(2)} ${cpY1.toFixed(2)}, ${cpX2.toFixed(2)} ${cpY2.toFixed(2)}, ${next.x.toFixed(2)} ${next.y.toFixed(2)}`;
    }
    return d;
  };

  const linePath = buildSmoothPath();
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(2)} ${vbHeight} L ${coords[0].x.toFixed(2)} ${vbHeight} Z`;

  const lastCoord = coords[coords.length - 1];
  const activeCoord = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <div className={`relative group select-none ${className}`} style={{ width }}>
      <svg
        viewBox={`0 0 ${vbWidth} ${vbHeight}`}
        preserveAspectRatio="none"
        className="overflow-visible w-full"
        style={{ height }}
        aria-label={ariaLabel}
        role="img"
      >
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={fillColor || color} stopOpacity="0.28" />
            <stop offset="60%" stopColor={fillColor || color} stopOpacity="0.08" />
            <stop offset="100%" stopColor={fillColor || color} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Shaded Area Fill */}
        {showArea && (
          <path d={areaPath} fill={`url(#${gradientId})`} />
        )}

        {/* Trajectory Stroke Line */}
        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="transition-all duration-200"
        />

        {/* Subtle Min/Max markers if enabled */}
        {showMinMaxDots && coords.map((c, i) => {
          const isMin = c.point.value === minVal;
          const isMax = c.point.value === maxVal;
          if (!isMin && !isMax) return null;
          return (
            <circle
              key={i}
              cx={c.x}
              cy={c.y}
              r={1.8}
              fill={isMax ? '#059669' : '#e11d48'}
              stroke="#ffffff"
              strokeWidth={1}
            />
          );
        })}

        {/* Terminal Endpoint Dot */}
        {showEndpointDot && (
          <g transform={`translate(${lastCoord.x}, ${lastCoord.y})`}>
            {/* Soft pulse glow ring */}
            <circle
              r={3.8}
              fill={color}
              opacity={0.3}
              className="animate-pulse"
            />
            {/* Core dot */}
            <circle
              r={2.4}
              fill="#ffffff"
              stroke={color}
              strokeWidth={1.8}
            />
          </g>
        )}

        {/* Hover Highlight Dot & Crosshair */}
        {activeCoord && (
          <g transform={`translate(${activeCoord.x}, ${activeCoord.y})`}>
            <line
              x1={0}
              y1={-activeCoord.y + paddingY}
              x2={0}
              y2={vbHeight - activeCoord.y}
              stroke={color}
              strokeWidth={1}
              strokeDasharray="2,2"
              opacity={0.5}
            />
            <circle
              r={4}
              fill={color}
              opacity={0.3}
            />
            <circle
              r={2.8}
              fill="#ffffff"
              stroke={color}
              strokeWidth={2}
            />
          </g>
        )}

        {/* Invisible Interactive Hit-Test Targets */}
        {showTooltip && coords.map((c, i) => (
          <rect
            key={i}
            x={i === 0 ? 0 : c.x - (usableW / points.length) / 2}
            y={0}
            width={usableW / points.length}
            height={vbHeight}
            fill="transparent"
            className="cursor-pointer"
            onMouseEnter={() => setHoveredIdx(i)}
            onMouseLeave={() => setHoveredIdx(null)}
          />
        ))}
      </svg>

      {/* Interactive Tooltip Card */}
      {showTooltip && activeCoord && (
        <div
          className="absolute z-30 pointer-events-none -top-10 transform -translate-x-1/2 bg-slate-900/95 text-white px-2 py-1 rounded-md text-[10px] font-medium shadow-md border border-slate-700 whitespace-nowrap backdrop-blur-xs flex items-center gap-1.5 transition-all duration-100"
          style={{
            left: `${(activeCoord.x / vbWidth) * 100}%`,
          }}
        >
          <span className="text-slate-300 font-semibold">{activeCoord.point.label}:</span>
          <span className="font-bold text-white tabular-nums">{activeCoord.point.formattedValue}</span>
          {activeCoord.point.note && (
            <span className="text-[9px] text-slate-400">({activeCoord.point.note})</span>
          )}
        </div>
      )}
    </div>
  );
};
