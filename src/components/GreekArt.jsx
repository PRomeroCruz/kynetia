/* =========================================================
   Ilustración grande de la antigua Grecia, animada:
   anillo con greca que gira, corona de laurel que se dibuja,
   casco corintio (o escudo espartano) que flota con un brillo
   dorado y destellos. Dibujo propio en SVG, sin imágenes.
   ========================================================= */

const LEAVES = Array.from({ length: 9 }, (_, i) => i);

function Wreath() {
  return (
    <g className="ga-wreath">
      <path className="ga-draw" d="M100 176C58 170 30 136 34 92" />
      <path className="ga-draw" d="M100 176c42-6 70-40 66-84" />
      {LEAVES.map((i) => {
        const t = i / 8;
        const th = 112 + t * 100; // ángulo en grados, de abajo hacia arriba por la izquierda
        const r = 70;
        const x = 100 + r * Math.cos((th * Math.PI) / 180);
        const y = 104 + r * Math.sin((th * Math.PI) / 180);
        const rot = th + 90;
        return (
          <g key={i} className="ga-leaf" style={{ animationDelay: `${0.25 + i * 0.07}s` }}>
            <ellipse cx={x} cy={y} rx="10" ry="4.6" transform={`rotate(${rot + 30} ${x} ${y})`} />
            <ellipse cx={200 - x} cy={y} rx="10" ry="4.6" transform={`rotate(${-(rot + 30)} ${200 - x} ${y})`} />
          </g>
        );
      })}
      <path className="ga-ribbon" d="M90 178l10-8 10 8M94 186l6-6 6 6" />
    </g>
  );
}

function Helmet() {
  return (
    <g className="ga-float">
      {/* Penacho de crin, de atrás hacia delante */}
      <path className="ga-crest" d="M70 74C64 44 84 24 110 26c18 2 30 16 28 44" />
      <path className="ga-bristles" d="M68 62l-9-3M70 50l-9-6M76 39l-7-8M86 31l-4-9M98 27l-1-10M110 26l2-10M122 29l5-9M131 36l7-7M137 46l9-4M139 58l9-1" />
      <path
        className="ga-metal"
        fillRule="evenodd"
        d="M100 58c-25 0-41 18-41 43v33c0 10 7 16 16 16h50c9 0 16-6 16-16v-33c0-25-16-43-41-43zM73 101h54c2 0 3 1 3 3v6c0 2-1 3-3 3l-17 2-2 35H92l-2-35-17-2c-2 0-3-1-3-3v-6c0-2 1-3 3-3z"
      />
      <path className="ga-line" d="M66 128c7 3 12 10 14 19M134 128c-7 3-12 10-14 19M76 84c7-7 15-10 24-10s17 3 24 10" />
    </g>
  );
}

function Shield() {
  return (
    <g className="ga-float">
      <circle className="ga-metal" cx="100" cy="104" r="48" />
      <circle className="ga-line" cx="100" cy="104" r="39" />
      <path className="ga-lambda" d="M80 130l20-50 20 50" />
    </g>
  );
}

export default function GreekArt({ kind = 'casco', size = 220 }) {
  const id = `ga-${kind}`;
  return (
    <svg className="greek-art" viewBox="0 0 200 200" width={size} height={size} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff3cf" />
          <stop offset="0.45" style={{ stopColor: "var(--accent)" }} />
          <stop offset="1" stopColor="#8a6a2c" />
        </linearGradient>
        <linearGradient id={`${id}-shine`} x1="-1" y1="0" x2="0" y2="0" gradientUnits="objectBoundingBox">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
          <animate attributeName="x1" values="-1;1.2" dur="4.5s" repeatCount="indefinite" />
          <animate attributeName="x2" values="0;2.2" dur="4.5s" repeatCount="indefinite" />
        </linearGradient>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" style={{ stopColor: "var(--accent)", stopOpacity: 0.35 }} />
          <stop offset="1" style={{ stopColor: "var(--accent)", stopOpacity: 0 }} />
        </radialGradient>
      </defs>

      <circle cx="100" cy="100" r="96" fill={`url(#${id}-glow)`} className="ga-pulse" />
      {/* Anillo con greca que gira despacio */}
      <g className="ga-ring">
        <circle cx="100" cy="100" r="92" />
        <circle cx="100" cy="100" r="84" />
        {Array.from({ length: 36 }, (_, i) => (
          <path key={i} d="M100 9v5h4v-3" transform={`rotate(${i * 10} 100 100)`} />
        ))}
      </g>

      <g style={{ '--gold': `url(#${id}-gold)` }}>
        <Wreath />
        {kind === 'escudo' ? <Shield /> : <Helmet />}
        {/* Brillo que cruza el metal */}
        <g className="ga-float ga-shine-layer" style={{ '--shine': `url(#${id}-shine)` }}>
          {kind === 'escudo' ? (
            <circle cx="100" cy="104" r="48" fill={`url(#${id}-shine)`} />
          ) : (
            <path fill={`url(#${id}-shine)`} d="M100 58c-25 0-41 18-41 43v33c0 10 7 16 16 16h50c9 0 16-6 16-16v-33c0-25-16-43-41-43z" />
          )}
        </g>
      </g>

      {/* Destellos */}
      {[
        [40, 44, 0],
        [162, 58, 1.2],
        [154, 150, 2.1],
        [46, 150, 3]
      ].map(([x, y, delay]) => (
        <path key={x} className="ga-spark" style={{ animationDelay: `${delay}s` }} d={`M${x} ${y - 5}v10M${x - 5} ${y}h10`} />
      ))}
    </svg>
  );
}
