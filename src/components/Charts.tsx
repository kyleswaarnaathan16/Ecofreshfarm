import { useMemo } from 'react';

interface ChartDataPoint {
  label: string;
  value: number;
  color?: string;
}

interface LineChartProps {
  data: { label: string; value: number }[];
  height?: number;
  color?: string;
  yLabel?: string;
}

export function LineChart({ data, height = 200, color = '#16a34a', yLabel }: LineChartProps) {
  const { points, maxVal, minVal } = useMemo(() => {
    if (data.length === 0) return { points: '', maxVal: 0, minVal: 0 };
    const values = data.map((d) => d.value);
    const max = Math.max(...values, 1);
    const min = Math.min(...values, 0);
    const range = max - min || 1;
    const width = 100;
    const step = data.length > 1 ? width / (data.length - 1) : 0;
    const pts = data
      .map((d, i) => {
        const x = i * step;
        const y = 100 - ((d.value - min) / range) * 100;
        return `${x},${y}`;
      })
      .join(' ');
    return { points: pts, maxVal: max, minVal: min };
  }, [data]);

  if (data.length === 0) {
    return <div className="flex items-center justify-center text-sm text-gray-400" style={{ height }}>No data available</div>;
  }

  return (
    <div className="w-full">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ height }} className="w-full">
        <defs>
          <linearGradient id="lineGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.3" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon
          points={`0,100 ${points} 100,100`}
          fill="url(#lineGradient)"
        />
        <polyline
          points={points}
          fill="none"
          stroke={color}
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {data.map((d, i) => {
          const step = data.length > 1 ? 100 / (data.length - 1) : 0;
          const x = i * step;
          const range = (maxVal - minVal) || 1;
          const y = 100 - ((d.value - minVal) / range) * 100;
          return <circle key={i} cx={x} cy={y} r="1" fill={color} vectorEffect="non-scaling-stroke" />;
        })}
      </svg>
      <div className="flex justify-between mt-2 text-xs text-gray-500 overflow-x-auto">
        {data.map((d, i) => (
          <span key={i} className="whitespace-nowrap flex-shrink-0">{d.label}</span>
        ))}
      </div>
      {yLabel && <p className="text-xs text-gray-400 mt-1">{yLabel}</p>}
    </div>
  );
}

interface BarChartProps {
  data: ChartDataPoint[];
  height?: number;
  horizontal?: boolean;
}

export function BarChart({ data, height = 200, horizontal = false }: BarChartProps) {
  const maxVal = useMemo(() => Math.max(...data.map((d) => d.value), 1), [data]);

  if (data.length === 0) {
    return <div className="flex items-center justify-center text-sm text-gray-400" style={{ height }}>No data available</div>;
  }

  if (horizontal) {
    return (
      <div className="space-y-2">
        {data.map((d, i) => (
          <div key={i} className="flex items-center gap-3">
            <span className="text-xs text-gray-600 w-28 truncate flex-shrink-0">{d.label}</span>
            <div className="flex-1 bg-gray-100 rounded-full h-5 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${(d.value / maxVal) * 100}%`, backgroundColor: d.color || '#16a34a' }}
              />
            </div>
            <span className="text-xs font-medium text-gray-700 w-12 text-right">{d.value}</span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-end justify-between gap-2" style={{ height }}>
        {data.map((d, i) => (
          <div key={i} className="flex-1 flex flex-col items-center justify-end h-full">
            <span className="text-xs font-medium text-gray-700 mb-1">{d.value}</span>
            <div
              className="w-full rounded-t-md transition-all duration-500 hover:opacity-80"
              style={{
                height: `${(d.value / maxVal) * 100}%`,
                backgroundColor: d.color || '#16a34a',
                minHeight: '4px',
              }}
            />
          </div>
        ))}
      </div>
      <div className="flex justify-between gap-2 mt-2">
        {data.map((d, i) => (
          <span key={i} className="flex-1 text-xs text-gray-500 text-center truncate">{d.label}</span>
        ))}
      </div>
    </div>
  );
}

interface DonutChartProps {
  data: { label: string; value: number; color: string }[];
  size?: number;
}

export function DonutChart({ data, size = 160 }: DonutChartProps) {
  const total = useMemo(() => data.reduce((sum, d) => sum + d.value, 0), [data]);
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  if (total === 0) {
    return <div className="flex items-center justify-center text-sm text-gray-400" style={{ width: size, height: size }}>No data</div>;
  }

  return (
    <div className="flex items-center gap-4">
      <svg width={size} height={size} viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="#f3f4f6" strokeWidth="12" />
        {data.map((d, i) => {
          const length = (d.value / total) * circumference;
          const dash = `${length} ${circumference - length}`;
          const circle = (
            <circle
              key={i}
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke={d.color}
              strokeWidth="12"
              strokeDasharray={dash}
              strokeDashoffset={-offset}
              transform="rotate(-90 50 50)"
            />
          );
          offset += length;
          return circle;
        })}
        <text x="50" y="50" textAnchor="middle" dy="0.3em" className="text-lg font-bold fill-gray-900" style={{ fontSize: '14px' }}>
          {total}
        </text>
      </svg>
      <div className="space-y-1.5">
        {data.map((d, i) => (
          <div key={i} className="flex items-center gap-2 text-sm">
            <span className="w-3 h-3 rounded-full" style={{ backgroundColor: d.color }} />
            <span className="text-gray-600">{d.label}</span>
            <span className="font-medium text-gray-900">{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
