import React from 'react';

interface SparklineProps {
  values: number[];
  labels?: string[];
  color?: string;
  height?: number;
  className?: string;
  valuePrefix?: string;
  valueSuffix?: string;
}

export const Sparkline: React.FC<SparklineProps> = ({
  values,
  labels,
  color = '#E11D2E',
  height = 96,
  className = '',
  valuePrefix = '',
  valueSuffix = '',
}) => {
  const uid = React.useId().replace(/:/g, '');
  if (!values || values.length < 2) {
    return (
      <div
        className={`flex items-center justify-center rounded border border-white/5 bg-white/[0.02] text-xs text-zinc-500 ${className}`}
        style={{ height }}
      >
        Dados disponíveis após a próxima corrida
      </div>
    );
  }

  const W = 400;
  const H = 120;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(1, max - min);
  const padX = 10;
  const padY = 14;

  const pts = values.map((v, i) => ({
    x: padX + (i / (values.length - 1)) * (W - padX * 2),
    y: H - padY - ((v - min) / span) * (H - padY * 2),
    v,
  }));

  const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaD = `${lineD} L ${pts[pts.length - 1].x.toFixed(1)} ${H} L ${pts[0].x.toFixed(1)} ${H} Z`;
  const last = pts[pts.length - 1];

  return (
    <div className={`w-full ${className}`}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full block" style={{ height }} preserveAspectRatio="none">
        <defs>
          <linearGradient id={`sg-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaD} fill={`url(#sg-${uid})`} />
        <path d={lineD} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={last.x} cy={last.y} r="4.5" fill={color} stroke="#0B0D10" strokeWidth="2" />
      </svg>
      <div className="flex items-center justify-between text-[11px] text-zinc-500 font-mono-num mt-1">
        <span>{labels?.[0] ?? ''}</span>
        <span className="text-zinc-300">
          Atual: {valuePrefix}{values[values.length - 1].toLocaleString('en-US')}{valueSuffix}
        </span>
      </div>
    </div>
  );
};

interface StatBarProps {
  label: string;
  value: number;
  max?: number;
  color?: string;
  suffix?: string;
}

export const StatBar: React.FC<StatBarProps> = ({
  label,
  value,
  max = 100,
  color = '#E11D2E',
  suffix = '',
}) => {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-zinc-400">{label}</span>
        <span className="font-mono-num font-medium text-zinc-100">
          {Math.round(value)}{suffix}
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
};
