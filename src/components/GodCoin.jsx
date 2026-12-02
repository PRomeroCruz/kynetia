/* =========================================================
   Moneda griega (tetradracma) con el perfil de un dios.
   Dibujo propio en SVG con trazo dorado: cabeza de perfil con
   barba, rizos y corona de laurel, borde de perlas y el nombre
   en griego. Se dibuja al aparecer y un brillo la recorre.
   ========================================================= */

export const GODS = [
  { id: 'zeus', greek: 'ΖΕΥΣ', name: 'Zeus', role: 'Rey de los dioses: disciplina y mando' },
  { id: 'herakles', greek: 'ΗΡΑΚΛΗΣ', name: 'Heracles', role: 'Doce trabajos: fuerza y constancia' },
  { id: 'poseidon', greek: 'ΠΟΣΕΙΔΩΝ', name: 'Poseidón', role: 'Señor del mar: aguante y temple' }
];

const BEADS = Array.from({ length: 56 }, (_, i) => i);
const CURLS = [
  [80, 80], [92, 70], [106, 64], [76, 118], [74, 136], [86, 126], [84, 144], [96, 136], [90, 158]
];
const BEARD = [
  [134, 142], [126, 150], [136, 156], [118, 158], [128, 164], [112, 166]
];

export default function GodCoin({ god = GODS[0], size = 240 }) {
  return (
    <svg className="god-coin" viewBox="0 0 220 220" width={size} height={size} role="img" aria-label={`Moneda griega con ${god.name}`}>
      <defs>
        <radialGradient id="gc-face" cx="40%" cy="35%" r="75%">
          <stop offset="0" stopColor="#f3dca4" />
          <stop offset="0.55" style={{ stopColor: 'var(--accent)' }} />
          <stop offset="1" stopColor="#7a5a22" />
        </radialGradient>
        <linearGradient id="gc-shine" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0.35" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="0.65" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id="gc-clip">
          <circle cx="110" cy="110" r="100" />
        </clipPath>
      </defs>

      {/* Disco de la moneda */}
      <circle cx="110" cy="110" r="104" className="gc-edge" />
      <circle cx="110" cy="110" r="100" fill="url(#gc-face)" className="gc-disc" />
      <g className="gc-beads">
        {BEADS.map((i) => (
          <circle key={i} cx={110 + 92 * Math.cos((i / 56) * Math.PI * 2)} cy={110 + 92 * Math.sin((i / 56) * Math.PI * 2)} r="2.1" />
        ))}
      </g>
      <circle cx="110" cy="110" r="86" className="gc-ring" />

      {/* Perfil del dios, mirando a la derecha */}
      <g className="gc-head" transform="translate(14 4) scale(0.9)">
        {/* Relieve: la silueta un poco más oscura, como acuñada */}
        <path
          className="gc-relief"
          d="M128 62C110 50 84 54 72 74C62 92 62 120 70 140C74 150 76 158 76 168C78 180 76 190 72 198L122 200C116 192 110 184 108 174C118 178 132 176 138 166C147 154 146 140 139 131L144 128L142 123L147 120L142 113L148 112C151 112 153 110 152 108L142 96C140 92 139 90 139 86C138 76 134 66 128 62Z"
        />
        {/* Nuca, cráneo y cuello */}
        <path className="gc-line gc-strong gc-draw" d="M128 62C110 50 84 54 72 74c-10 18-10 46-2 66 4 10 6 18 6 28" />
        <path className="gc-line gc-strong gc-draw" d="M76 168c2 12 0 22-4 30M108 174c2 10 6 18 12 24M66 200q30 6 60 0" />
        {/* Frente, nariz griega, labios */}
        <path
          className="gc-line gc-strong gc-draw"
          d="M128 62c6 4 10 14 11 24 0 4 1 6 3 10l10 12c1 2-1 4-4 4l-6 1c1 3 3 5 5 7-2 2-4 2-5 3 2 1 3 3 2 5-2 2-4 2-5 3"
        />
        {/* Barba */}
        <path className="gc-line gc-strong gc-draw" d="M139 131c7 9 8 23-1 35-8 10-24 12-34 4" />
        {BEARD.map(([x, y], i) => (
          <path key={i} className="gc-line gc-draw" style={{ animationDelay: `${0.5 + i * 0.05}s` }} d={`M${x} ${y}c-4-2-4-8 0-9 4 0 5 5 1 7`} />
        ))}
        {/* Bigote */}
        <path className="gc-line gc-draw" d="M142 123c-6-1-12 2-16 6" />
        {/* Ceja y ojo */}
        <path className="gc-line gc-draw" d="M120 84c5-3 11-3 16 0M124 91c3-2 7-2 9 0M125 95c2 1 5 1 7 0" />
        {/* Oreja */}
        <path className="gc-line gc-draw" d="M98 104c-6 2-6 14 0 16 4 0 5-6 2-8" />
        {/* Rizos del pelo */}
        {CURLS.map(([x, y], i) => (
          <path key={i} className="gc-line gc-draw" style={{ animationDelay: `${0.3 + i * 0.05}s` }} d={`M${x} ${y}c-5-1-7-8-1-10 5-1 7 5 3 8`} />
        ))}
        {/* Corona de laurel */}
        <path className="gc-line gc-strong gc-draw" d="M70 102C86 86 106 72 130 64" />
        {[0, 1, 2, 3, 4].map((i) => {
          const x = 74 + i * 12;
          const y = 96 - i * 7;
          return (
            <g key={i} className="gc-leaf" style={{ animationDelay: `${0.7 + i * 0.06}s` }}>
              <path d={`M${x} ${y}c1-8 8-12 14-10-2 7-8 11-14 10z`} />
              <path d={`M${x + 2} ${y + 3}c5 5 12 5 15 1-5-4-11-4-15-1z`} />
            </g>
          );
        })}
      </g>

      {/* Brillo que cruza la moneda */}
      <g clipPath="url(#gc-clip)">
        <rect className="gc-shine" x="-220" y="0" width="220" height="220" fill="url(#gc-shine)" />
      </g>
    </svg>
  );
}
