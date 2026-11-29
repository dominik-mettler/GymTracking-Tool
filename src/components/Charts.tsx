import { useMemo, useState } from 'react';

export interface Point {
  x: number; // timestamp
  y: number;
}

const W = 340;
const H = 180;
const PAD = { l: 40, r: 12, t: 14, b: 26 };

function niceTicks(min: number, max: number, count = 4): number[] {
  if (min === max) {
    const d = Math.abs(min) * 0.1 || 1;
    min -= d;
    max += d;
  }
  const span = max - min;
  const step0 = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(step0)));
  const norm = step0 / mag;
  const step = (norm >= 5 ? 10 : norm >= 2 ? 5 : norm >= 1 ? 2 : 1) * mag;
  const start = Math.floor(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 0.5; v += step) ticks.push(Number(v.toFixed(6)));
  return ticks;
}

function compact(n: number): string {
  const a = Math.abs(n);
  if (a >= 1e6) return `${+(n / 1e6).toFixed(1)}M`;
  if (a >= 1e4) return `${+(n / 1e3).toFixed(0)}k`;
  if (a >= 1e3) return `${+(n / 1e3).toFixed(1)}k`;
  return `${+n.toFixed(1)}`;
}

/** Line chart with hover/tap readout. Values are already in display units. */
export function LineChart({
  points,
  fmtX,
  fmtY,
  emptyText
}: {
  points: Point[];
  fmtX: (x: number) => string;
  fmtY: (y: number) => string;
  emptyText: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const geo = useMemo(() => {
    if (!points.length) return null;
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const ticks = niceTicks(Math.min(...ys), Math.max(...ys));
    const yMin = ticks[0];
    const yMax = ticks[ticks.length - 1];
    const xMin = Math.min(...xs);
    const xMax = Math.max(...xs);
    const sx = (x: number) => (xMax === xMin ? (PAD.l + W - PAD.r) / 2 : PAD.l + ((x - xMin) / (xMax - xMin)) * (W - PAD.l - PAD.r));
    const sy = (y: number) => PAD.t + (1 - (y - yMin) / (yMax - yMin || 1)) * (H - PAD.t - PAD.b);
    return { ticks, sx, sy, xMin, xMax };
  }, [points]);

  if (!geo) return <div className="chart-empty">{emptyText}</div>;
  const { ticks, sx, sy, xMin, xMax } = geo;
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join('');
  const area = `${d}L${sx(points[points.length - 1].x).toFixed(1)},${H - PAD.b}L${sx(points[0].x).toFixed(1)},${H - PAD.b}Z`;
  const hp = hover != null ? points[hover] : points[points.length - 1];

  const onMove = (clientX: number, rect: DOMRect) => {
    const x = ((clientX - rect.left) / rect.width) * W;
    let best = 0;
    let bd = Infinity;
    points.forEach((p, i) => {
      const dd = Math.abs(sx(p.x) - x);
      if (dd < bd) {
        bd = dd;
        best = i;
      }
    });
    setHover(best);
  };

  return (
    <div className="chart">
      <div className="chart-readout">
        <strong>{fmtY(hp.y)}</strong>
        <span>{fmtX(hp.x)}</span>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="chart-svg"
        onMouseMove={(e) => onMove(e.clientX, e.currentTarget.getBoundingClientRect())}
        onMouseLeave={() => setHover(null)}
        onTouchMove={(e) => onMove(e.touches[0].clientX, e.currentTarget.getBoundingClientRect())}
        onTouchStart={(e) => onMove(e.touches[0].clientX, e.currentTarget.getBoundingClientRect())}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={sy(t)} y2={sy(t)} className="chart-grid" />
            <text x={PAD.l - 6} y={sy(t) + 4} textAnchor="end" className="chart-label">
              {compact(t)}
            </text>
          </g>
        ))}
        <text x={PAD.l} y={H - 6} className="chart-label">
          {fmtX(xMin)}
        </text>
        {xMax !== xMin && (
          <text x={W - PAD.r} y={H - 6} textAnchor="end" className="chart-label">
            {fmtX(xMax)}
          </text>
        )}
        <path d={area} className="chart-area" />
        <path d={d} className="chart-line" />
        {points.length < 40 && points.map((p, i) => <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={3} className="chart-dot" />)}
        <circle cx={sx(hp.x)} cy={sy(hp.y)} r={5.5} className="chart-dot-active" />
      </svg>
    </div>
  );
}

export interface Bar {
  label: string;
  value: number;
}

/** Vertical bar chart. */
export function BarChart({ bars, fmtY, emptyText }: { bars: Bar[]; fmtY: (y: number) => string; emptyText: string }) {
  const [hover, setHover] = useState<number | null>(null);
  if (!bars.length || bars.every((b) => b.value === 0)) return <div className="chart-empty">{emptyText}</div>;
  const ticks = niceTicks(0, Math.max(...bars.map((b) => b.value)), 3);
  const yMax = ticks[ticks.length - 1] || 1;
  const innerW = W - PAD.l - PAD.r;
  const bw = innerW / bars.length;
  const sy = (y: number) => PAD.t + (1 - y / yMax) * (H - PAD.t - PAD.b);
  const hi = hover ?? bars.length - 1;
  const labelEvery = Math.ceil(bars.length / 6);
  return (
    <div className="chart">
      <div className="chart-readout">
        <strong>{fmtY(bars[hi].value)}</strong>
        <span>{bars[hi].label}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg" onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={sy(t)} y2={sy(t)} className="chart-grid" />
            <text x={PAD.l - 6} y={sy(t) + 4} textAnchor="end" className="chart-label">
              {compact(t)}
            </text>
          </g>
        ))}
        {bars.map((b, i) => {
          const x = PAD.l + i * bw + bw * 0.18;
          const h = Math.max(b.value > 0 ? 2 : 0, H - PAD.b - sy(b.value));
          return (
            <g key={i} onMouseEnter={() => setHover(i)} onClick={() => setHover(i)} onTouchStart={() => setHover(i)}>
              <rect x={PAD.l + i * bw} y={PAD.t} width={bw} height={H - PAD.t - PAD.b} fill="transparent" />
              <rect x={x} y={H - PAD.b - h} width={bw * 0.64} height={h} rx={3} className={i === hi ? 'chart-bar active' : 'chart-bar'} />
              {i % labelEvery === 0 && (
                <text x={PAD.l + i * bw + bw / 2} y={H - 8} textAnchor="middle" className="chart-label">
                  {b.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** Horizontal bars for category breakdowns. */
export function HBars({ rows, fmt }: { rows: { label: string; value: number }[]; fmt: (v: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="hbars">
      {rows.map((r) => (
        <div className="hbar-row" key={r.label}>
          <span className="hbar-label">{r.label}</span>
          <div className="hbar-track">
            <div className="hbar-fill" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
          <span className="hbar-value">{fmt(r.value)}</span>
        </div>
      ))}
    </div>
  );
}
