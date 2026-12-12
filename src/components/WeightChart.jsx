import { useEffect, useMemo, useRef, useState } from 'react';
import { tipSide } from '../lib/chart.js';
import { diffDays, formatShort } from '../lib/dates.js';

const H = 240;
const PAD = { l: 40, r: 14, t: 14, b: 28 };
const nf = (n) => n.toLocaleString('es-ES', { maximumFractionDigits: 1, minimumFractionDigits: 1 });

/* Gráfica de peso: pesajes (puntos) y tendencia de 7 días (línea) */
export default function WeightChart({ data }) {
  const [hover, setHover] = useState(null);
  const box = useRef(null);
  const [W, setW] = useState(640);

  // La gráfica se dibuja al ancho real para que el texto no se agrande
  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, [data.length >= 2]);

  const geo = useMemo(() => {
    if (data.length < 2) return null;
    const first = data[0].d;
    const span = Math.max(1, diffDays(first, data[data.length - 1].d));
    const vals = data.flatMap((p) => [p.peso, p.media]);
    const lo = Math.floor(Math.min(...vals) - 0.5);
    const hi = Math.ceil(Math.max(...vals) + 0.5);
    const x = (d) => PAD.l + (diffDays(first, d) / span) * (W - PAD.l - PAD.r);
    const y = (v) => PAD.t + (1 - (v - lo) / (hi - lo)) * (H - PAD.t - PAD.b);
    const step = Math.max(0.5, Math.ceil((hi - lo) / 4 / 0.5) * 0.5);
    const ticks = [];
    for (let v = lo; v <= hi + 0.001; v += step) ticks.push(v);
    const pts = data.map((p) => ({ ...p, x: x(p.d), yp: y(p.peso), ym: y(p.media) }));
    return { pts, ticks, y, line: pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.ym.toFixed(1)}`).join(' ') };
  }, [data, W]);

  if (!geo) return <p className="mute small">Con dos pesajes o más aparece aquí la gráfica de tu peso y su tendencia.</p>;

  function onMove(e) {
    const r = e.currentTarget.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width) * W;
    let best = geo.pts[0];
    geo.pts.forEach((p) => {
      if (Math.abs(p.x - mx) < Math.abs(best.x - mx)) best = p;
    });
    setHover(best);
  }

  const mid = geo.pts[Math.floor(geo.pts.length / 2)];
  const labels = [geo.pts[0], mid, geo.pts[geo.pts.length - 1]].map((p, i) => (i === 1 && (Math.abs(p.x - geo.pts[0].x) < 70 || Math.abs(p.x - geo.pts.at(-1).x) < 70) ? null : p));

  return (
    <figure className="chart">
      <div className="chart-legend" aria-hidden="true">
        <span>
          <i className="lg-dot" /> Pesaje
        </span>
        <span>
          <i className="lg-line" /> Tendencia (media de 7 días)
        </span>
      </div>
      <div className="chart-box" ref={box}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Peso: de ${nf(data[0].peso)} a ${nf(data[data.length - 1].peso)} kg`}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
        >
          {geo.ticks.map((v) => (
            <g key={v}>
              <line x1={PAD.l} x2={W - PAD.r} y1={geo.y(v)} y2={geo.y(v)} className="grid" />
              <text x={PAD.l - 8} y={geo.y(v) + 4} textAnchor="end" className="axis">
                {v.toLocaleString('es-ES')}
              </text>
            </g>
          ))}
          {labels.map((p, i) => p && (
            <text key={i} x={p.x} y={H - 8} textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'} className="axis">
              {formatShort(p.d)}
            </text>
          ))}
          <path d={geo.line} className="trend draw" pathLength="1" />
          {geo.pts.map((p) => (
            <circle key={p.d} cx={p.x} cy={p.yp} r="4" className="dot" />
          ))}
          {hover && (
            <g>
              <line x1={hover.x} x2={hover.x} y1={PAD.t} y2={H - PAD.b} className="cross" />
              <circle cx={hover.x} cy={hover.ym} r="5" className="trend-dot" />
            </g>
          )}
        </svg>
        {hover && (
          <div className={`chart-tip ${tipSide(hover.x / W)}`} style={{ left: `${(hover.x / W) * 100}%` }}>
            <b>{formatShort(hover.d)}</b>
            <span>Pesaje: {nf(hover.peso)} kg</span>
            <span>Tendencia: {nf(hover.media)} kg</span>
          </div>
        )}
      </div>
    </figure>
  );
}
