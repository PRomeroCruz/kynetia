import { useId } from 'react';

/* Anillo de progreso con el degradado de la marca. `value` entre 0 y 1. */
export default function Ring({ value, size = 120, stroke = 12, children }) {
  const id = useId();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value || 0));

  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--g1)' }} />
            <stop offset="1" style={{ stopColor: 'var(--g3)' }} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        {v > 0.001 && (
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${c * v} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          className="ring-val"
          style={{ transition: 'stroke-dasharray .5s ease', '--c': `${c}` }}
        />
        )}
      </svg>
      <div className="ring-in">{children}</div>
    </div>
  );
}
