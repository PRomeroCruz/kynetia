import { useId } from 'react';

/* Marca de Kynetia: barras que suben (entrenamiento, registro y evolución). */
const PATH =
  'M4 84 L36 84 L39.5 77 L7.5 77 Z M32 84 L40 84 L57.0 50 L49.0 50 Z M49.0 50 L64.0 50 L60.5 57 L45.5 57 Z M54 78 L62 78 L79.0 44 L71.0 44 Z M71.0 44 L86.0 44 L82.5 51 L67.5 51 Z M76 72 L84 72 L101.0 38 L93.0 38 Z M93.0 38 L108.0 38 L104.5 45 L89.5 45 Z M98 66 L106 66 L123.0 32 L115.0 32 Z M115.0 32 L147.0 32 L143.5 39 L111.5 39 Z';

export default function Logo({ size = 46, title }) {
  const id = useId();
  return (
    <svg
      className="logo"
      viewBox="0 12 150 76"
      width={size}
      height={(size * 76) / 150}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <defs>
        <linearGradient id={id} x1="0" x2="1">
          <stop offset="0" style={{ stopColor: 'var(--g1)' }} />
          <stop offset=".5" style={{ stopColor: 'var(--g2)' }} />
          <stop offset="1" style={{ stopColor: 'var(--g3)' }} />
        </linearGradient>
      </defs>
      <path d={PATH} fill={`url(#${id})`} />
    </svg>
  );
}
