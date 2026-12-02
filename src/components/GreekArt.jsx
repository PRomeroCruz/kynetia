/* =========================================================
   Medallón griego (dibujo propio en SVG, trazo dorado fino):
   casco corintio de perfil, escudo espartano o columna jónica,
   dentro de una corona de laurel y un anillo con greca.
   Se dibuja al aparecer y respira despacio.
   ========================================================= */

const LEAVES = Array.from({ length: 8 }, (_, i) => i);

function Wreath() {
  return (
    <g className="ga-wreath">
      <path className="ga-stroke ga-draw" d="M96 172C58 166 32 134 36 94" />
      <path className="ga-stroke ga-draw" d="M104 172c38-6 64-38 60-78" />
      {LEAVES.map((i) => {
        const th = 116 + (i / 7) * 92;
        const x = 100 + 68 * Math.cos((th * Math.PI) / 180);
        const y = 104 + 68 * Math.sin((th * Math.PI) / 180);
        const rot = th + 120;
        return (
          <g key={i} className="ga-leaf" style={{ animationDelay: `${0.5 + i * 0.06}s` }}>
            <path className="ga-stroke ga-leaf-shape" d="M0 0c4-5 12-6 18-2-5 5-13 6-18 2z" transform={`translate(${x} ${y}) rotate(${rot})`} />
            <path className="ga-stroke ga-leaf-shape" d="M0 0c4-5 12-6 18-2-5 5-13 6-18 2z" transform={`translate(${200 - x} ${y}) rotate(${180 - rot}) scale(1 -1)`} />
          </g>
        );
      })}
    </g>
  );
}

/* Casco corintio de perfil, mirando a la derecha, con penacho grabado */
function Helmet() {
  return (
    <g className="ga-subject">
      {/* Penacho: líneas finas como un grabado */}
      <g className="ga-crest">
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} className="ga-stroke ga-draw" style={{ animationDelay: `${0.15 + i * 0.04}s` }} d={`M${66 + i * 1.2} ${80 - i * 0.6}C${70 + i} ${44 - i * 1.6} ${112 + i} ${34 - i * 1.4} ${142 - i * 0.4} ${62 - i * 0.2}`} />
        ))}
      </g>
      <path
        className="ga-stroke ga-strong ga-draw"
        d="M60 138C52 110 57 80 84 66c24-12 52-7 64 16 6 11 7 23 3 33l-2 6v14c0 13-4 25-11 36h-14c2-12 2-22-4-30l-15-2c-6 0-9 4-9 9v8c-9 2-22 0-34-12z"
      />
      <path className="ga-stroke ga-draw" d="M118 104c9-5 22-5 31 2v9c-10-3-21-1-29 4z" />
      <path className="ga-stroke ga-draw" d="M86 78c16-6 38-6 58 6M70 120c8 8 18 12 26 12M62 132c-4 8-4 16 0 22" />
      <circle className="ga-stroke" cx="80" cy="100" r="2.2" />
      <circle className="ga-stroke" cx="88" cy="114" r="2.2" />
    </g>
  );
}

/* Escudo espartano (hoplon) con la lambda */
function Shield() {
  return (
    <g className="ga-subject">
      <circle className="ga-stroke ga-strong ga-draw" cx="100" cy="104" r="46" />
      <circle className="ga-stroke ga-draw" cx="100" cy="104" r="38" />
      <path className="ga-stroke ga-strong ga-draw" d="M80 128l20-48 20 48" />
      {Array.from({ length: 12 }, (_, i) => (
        <circle key={i} className="ga-dot" cx={100 + 42 * Math.cos((i * 30 * Math.PI) / 180)} cy={104 + 42 * Math.sin((i * 30 * Math.PI) / 180)} r="1.6" />
      ))}
    </g>
  );
}

/* Columna jónica */
function Column() {
  return (
    <g className="ga-subject">
      <path className="ga-stroke ga-strong ga-draw" d="M70 58h60M74 64h52" />
      <path className="ga-stroke ga-draw" d="M74 64c-12 0-14 14-4 14 6 0 6-7 1-7M126 64c12 0 14 14 4 14-6 0-6-7-1-7" />
      <path className="ga-stroke ga-draw" d="M80 76h40M82 80v66M90 80v66M100 80v66M110 80v66M118 80v66" />
      <path className="ga-stroke ga-strong ga-draw" d="M76 146h48M70 152h60M66 158h68" />
    </g>
  );
}

const SUBJECTS = { casco: Helmet, escudo: Shield, laurel: Column };

export default function GreekArt({ kind = 'casco', size = 220 }) {
  const Subject = SUBJECTS[kind] || Helmet;
  return (
    <svg className="greek-art" viewBox="0 0 200 200" width={size} height={size} aria-hidden="true">
      <defs>
        <radialGradient id="ga-glow">
          <stop offset="0" style={{ stopColor: 'var(--accent)', stopOpacity: 0.22 }} />
          <stop offset="1" style={{ stopColor: 'var(--accent)', stopOpacity: 0 }} />
        </radialGradient>
      </defs>
      <circle cx="100" cy="100" r="98" fill="url(#ga-glow)" className="ga-breathe" />
      {/* Anillo con greca */}
      <g className="ga-ring">
        <circle className="ga-stroke ga-thin" cx="100" cy="100" r="94" />
        <circle className="ga-stroke ga-thin" cx="100" cy="100" r="86" />
        {Array.from({ length: 40 }, (_, i) => (
          <path key={i} className="ga-stroke ga-thin" d="M98 8v6h5v-3h-2" transform={`rotate(${i * 9} 100 100)`} />
        ))}
      </g>
      <Wreath />
      <Subject />
    </svg>
  );
}
