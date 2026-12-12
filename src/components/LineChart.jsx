import { useMemo, useState } from 'react';
import { useWidth } from '../hooks/useWidth.js';
import { tipSide } from '../lib/chart.js';
import { diffDays, formatShort } from '../lib/dates.js';

const H = 200;
const PAD = { l: 40, r: 12, t: 12, b: 26 };
const f1 = (n) => n.toLocaleString('es-ES', { maximumFractionDigits: 1 });

/* Línea de una sola serie a lo largo del tiempo: [{ d, v }] */
export default function LineChart({ data, unit = '', label = 'Valor' }) {
  const [ref, W] = useWidth();
  const [hover, setHover] = useState(null);

  const geo = useMemo(() => {
    if (data.length < 2) return null;
    const first = data[0].d;
    const span = Math.max(1, diffDays(first, data[data.length - 1].d));
    const vals = data.map((p) => p.v);
    const pad = Math.max(1, (Math.max(...vals) - Math.min(...vals)) * 0.15);
    const lo = Math.floor(Math.min(...vals) - pad);
    const hi = Math.ceil(Math.max(...vals) + pad);
    const x = (d) => PAD.l + (diffDays(first, d) / span) * (W - PAD.l - PAD.r);
    const y = (v) => PAD.t + (1 - (v - lo) / (hi - lo)) * (H - PAD.t - PAD.b);
    const pts = data.map((p) => ({ ...p, x: x(p.d), y: y(p.v) }));
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const area = `${line} L${pts.at(-1).x.toFixed(1)} ${H - PAD.b} L${pts[0].x.toFixed(1)} ${H - PAD.b} Z`;
    return { pts, line, area, y, ticks: [lo, (lo + hi) / 2, hi] };
  }, [data, W]);

  if (!geo) return <p className="mute small">Hacen falta al menos dos registros para dibujar la evolución.</p>;

  function onMove(e) {
    const r = e.currentTarget.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width) * W;
    setHover(geo.pts.reduce((a, p) => (Math.abs(p.x - mx) < Math.abs(a.x - mx) ? p : a)));
  }

  return (
    <figure className="chart">
      <div className="chart-box" ref={ref}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label}: de ${f1(data[0].v)} a ${f1(data.at(-1).v)} ${unit}`} onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
          <defs>
            <linearGradient id="area-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="var(--accent)" stopOpacity="0.22" />
              <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {geo.ticks.map((v) => (
            <g key={v}>
              <line x1={PAD.l} x2={W - PAD.r} y1={geo.y(v)} y2={geo.y(v)} className="grid" />
              <text x={PAD.l - 6} y={geo.y(v) + 4} textAnchor="end" className="axis">
                {f1(v)}
              </text>
            </g>
          ))}
          <text x={geo.pts[0].x} y={H - 8} className="axis">
            {formatShort(geo.pts[0].d)}
          </text>
          <text x={geo.pts.at(-1).x} y={H - 8} textAnchor="end" className="axis">
            {formatShort(geo.pts.at(-1).d)}
          </text>
          <path d={geo.area} fill="url(#area-fill)" />
          <path d={geo.line} className="trend draw" pathLength="1" />
          {geo.pts.map((p) => (
            <circle key={p.d + p.v} cx={p.x} cy={p.y} r="4" className="trend-dot" />
          ))}
          {hover && <line x1={hover.x} x2={hover.x} y1={PAD.t} y2={H - PAD.b} className="cross" />}
        </svg>
        {hover && (
          <div className={`chart-tip ${tipSide(hover.x / W)}`} style={{ left: `${(hover.x / W) * 100}%` }}>
            <b>{formatShort(hover.d)}</b>
            <span>
              {label}: {f1(hover.v)} {unit}
            </span>
          </div>
        )}
      </div>
    </figure>
  );
}
