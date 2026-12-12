import { useState } from 'react';
import { tipSide } from '../lib/chart.js';
import { useWidth } from '../hooks/useWidth.js';

const H = 200;
const PAD = { l: 36, r: 8, t: 10, b: 26 };

/* Barras por semana. Si los datos traen `target`, se marca con una raya (lo que pedía el plan). */
export default function BarChart({ data, unit = '', format = (n) => n.toLocaleString('es-ES', { maximumFractionDigits: 1 }), targetLabel }) {
  const [ref, W] = useWidth();
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...data.map((p) => Math.max(p.v || 0, p.target || 0)));
  const nice = niceMax(max);
  const plotW = W - PAD.l - PAD.r;
  const step = plotW / data.length;
  const bw = Math.min(34, step * 0.62);
  const y = (v) => PAD.t + (1 - v / nice) * (H - PAD.t - PAD.b);
  const ticks = [0, nice / 2, nice];
  const every = Math.ceil(data.length / Math.max(2, Math.floor(plotW / 58)));
  const hasTarget = data.some((p) => p.target != null);

  return (
    <figure className="chart">
      {hasTarget && (
        <div className="chart-legend" aria-hidden="true">
          <span>
            <i className="lg-bar" /> Hecho
          </span>
          <span>
            <i className="lg-target" /> {targetLabel}
          </span>
        </div>
      )}
      <div className="chart-box" ref={ref}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={data.map((p) => `${p.label}: ${format(p.v || 0)} ${unit}`).join(', ')} onPointerLeave={() => setHover(null)}>
          {ticks.map((v) => (
            <g key={v}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} className="grid" />
              <text x={PAD.l - 6} y={y(v) + 4} textAnchor="end" className="axis">
                {format(v)}
              </text>
            </g>
          ))}
          {data.map((p, i) => {
            const cx = PAD.l + step * i + step / 2;
            const v = p.v || 0;
            const top = y(v);
            const showLabel = (data.length - 1 - i) % every === 0;
            return (
              <g key={p.label} onPointerEnter={() => setHover({ ...p, x: cx })}>
                <rect x={cx - step / 2} y={PAD.t} width={step} height={H - PAD.t - PAD.b} fill="transparent" />
                {v > 0 && <path d={roundTop(cx - bw / 2, top, bw, y(0) - top)} className={`bar ${p.current ? 'current' : ''} ${hover?.label === p.label ? 'hl' : ''}`} style={{ animationDelay: `${i * 35}ms` }} />}
                {p.target != null && <line x1={cx - bw / 2 - 3} x2={cx + bw / 2 + 3} y1={y(p.target)} y2={y(p.target)} className="target" />}
                {showLabel && (
                  <text x={cx} y={H - 8} textAnchor="middle" className="axis">
                    {p.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        {hover && (
          <div className={`chart-tip ${tipSide(hover.x / W)}`} style={{ left: `${(hover.x / W) * 100}%` }}>
            <b>{hover.title || hover.label}</b>
            <span>
              {format(hover.v || 0)} {unit}
            </span>
            {hover.target != null && (
              <span className="mute">
                {targetLabel}: {format(hover.target)} {unit}
              </span>
            )}
          </div>
        )}
      </div>
    </figure>
  );
}

function niceMax(v) {
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

/* Barra con las esquinas de arriba redondeadas (4 px) y la base recta */
function roundTop(x, y, w, h) {
  const r = Math.min(4, w / 2, h);
  return `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h}Z`;
}
