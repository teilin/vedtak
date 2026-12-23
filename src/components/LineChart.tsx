import { useId, useState } from 'react';

export interface Line {
  key: string;
  label: string;
  values: number[];
  /** 'focus' lines take the accent colour; 'ref' is the dark reference; 'muted' sits in the background. */
  role: 'focus' | 'ref' | 'muted';
}

interface Props {
  x: string[];
  lines: Line[];
  format: (n: number) => string;
  yLabel: string;
  caption: string;
  baseline?: number;
}

const W = 720;
const H = 340;
const BASE_M = { t: 16, b: 32, l: 48 };

export function LineChart({ x, lines, format, yLabel, caption, baseline }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const id = useId();
  // Room on the right for the longest end label (monospace, ~7.3px per character at 12px).
  const longest = Math.max(...lines.map((l) => `${l.label} ${format(l.values[l.values.length - 1])}`.length));
  const M = { ...BASE_M, r: Math.min(260, 24 + longest * 7.3) };

  const all = lines.flatMap((l) => l.values);
  const lo = Math.floor(Math.min(...all, baseline ?? Infinity) / 5) * 5;
  const hi = Math.ceil(Math.max(...all) / 5) * 5;
  const sx = (i: number) => M.l + (i / (x.length - 1)) * (W - M.l - M.r);
  const sy = (v: number) => M.t + (1 - (v - lo) / (hi - lo)) * (H - M.t - M.b);
  const ticks = Array.from({ length: (hi - lo) / 5 + 1 }, (_, i) => lo + i * 5);

  // Spread end labels so they never overlap (min 15px apart).
  const ends = lines
    .map((l) => ({ l, y: sy(l.values[l.values.length - 1]) }))
    .sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 15) ends[i].y = ends[i - 1].y + 15;
  // Keep the stack inside the plot: push it down if the top label would be clipped.
  const shift = Math.max(0, M.t + 2 - (ends[0]?.y ?? 0));
  ends.forEach((e) => (e.y += shift));

  const order = [...lines].sort((a, b) => (a.role === 'muted' ? -1 : 0) - (b.role === 'muted' ? -1 : 0));

  return (
    <figure className="chart">
      <div className="chart-tools">
        <span className="chart-ylabel">{yLabel}</span>
        <button className="link-btn" onClick={() => setTable((t) => !t)} aria-controls={id}>
          {table ? 'Vis graf' : 'Vis tabell'}
        </button>
      </div>
      {table ? (
        <div className="table-wrap" id={id}>
          <table>
            <thead>
              <tr>
                <th></th>
                {x.map((v) => (
                  <th key={v}>{v}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.key}>
                  <th>{l.label}</th>
                  {l.values.map((v, i) => (
                    <td key={i}>{format(v)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="chart-box" id={id}>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={caption} onMouseLeave={() => setHover(null)}>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={M.l} x2={W - M.r} y1={sy(t)} y2={sy(t)} className={t === baseline ? 'axis-base' : 'grid'} />
                <text x={M.l - 8} y={sy(t) + 4} className="tick" textAnchor="end">
                  {t}
                </text>
              </g>
            ))}
            {x.map((v, i) => (
              <text key={v} x={sx(i)} y={H - 10} className="tick" textAnchor="middle">
                {i % 2 === 0 || i === x.length - 1 ? v : ''}
              </text>
            ))}
            {order.map((l) => (
              <polyline
                key={l.key}
                className={`line line-${l.role}`}
                points={l.values.map((v, i) => `${sx(i)},${sy(v)}`).join(' ')}
              />
            ))}
            {ends.map(({ l, y }) => (
              <g key={l.key}>
                <circle cx={sx(x.length - 1)} cy={sy(l.values[l.values.length - 1])} r="4" className={`dot dot-${l.role}`} />
                <text x={sx(x.length - 1) + 10} y={y + 4} className={`end-label end-${l.role}`}>
                  {l.label} {format(l.values[l.values.length - 1])}
                </text>
              </g>
            ))}
            {hover !== null && (
              <g pointerEvents="none">
                <line x1={sx(hover)} x2={sx(hover)} y1={M.t} y2={H - M.b} className="crosshair" />
                {lines.map((l) => (
                  <circle key={l.key} cx={sx(hover)} cy={sy(l.values[hover])} r="4" className={`dot dot-${l.role}`} />
                ))}
              </g>
            )}
            {x.map((v, i) => (
              <rect
                key={v}
                x={sx(i) - (W - M.l - M.r) / (x.length - 1) / 2}
                y={M.t}
                width={(W - M.l - M.r) / (x.length - 1)}
                height={H - M.t - M.b}
                fill="transparent"
                onMouseEnter={() => setHover(i)}
                onTouchStart={() => setHover(i)}
              />
            ))}
          </svg>
          {hover !== null && (
            <div
              className="tooltip"
              style={{ left: `${(sx(hover) / W) * 100}%`, transform: hover > x.length / 2 ? 'translateX(-105%)' : 'translateX(5%)' }}
            >
              <strong>{x[hover]}</strong>
              {[...lines]
                .sort((a, b) => b.values[hover] - a.values[hover])
                .map((l) => (
                  <div key={l.key} className="tt-row">
                    <span className={`swatch sw-${l.role}`} />
                    {l.label}
                    <span className="tt-val">{format(l.values[hover])}</span>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
