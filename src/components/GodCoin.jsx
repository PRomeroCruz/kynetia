/* =========================================================
   Moneda griega con el busto de un dios: silueta dorada sobre
   bronce oscuro, corona de laurel, rizos y barba, y el símbolo
   de cada dios detrás (rayo, tridente o maza). Dibujo propio.
   ========================================================= */

export const GODS = [
  { id: 'zeus', greek: 'ΖΕΥΣ', name: 'Zeus', role: 'Rey de los dioses: disciplina y mando' },
  { id: 'herakles', greek: 'ΗΡΑΚΛΗΣ', name: 'Heracles', role: 'Doce trabajos: fuerza y constancia' },
  { id: 'poseidon', greek: 'ΠΟΣΕΙΔΩΝ', name: 'Poseidón', role: 'Señor del mar: aguante y temple' }
];

const ATTR = {
  zeus: 'M58 34L76 88H62l18 60-30-68h16z',
  poseidon: 'M66 150V58M66 58l-12-14v18M66 58l12-14v18M66 40v18M54 44l-4-4M78 44l4-4M66 34l-4 6h8z',
  herakles: 'M56 150l6-80c1-10 18-10 19 0l-5 80z'
};

const BEADS = Array.from({ length: 64 }, (_, i) => i);

export default function GodCoin({ god = GODS[0], size = 240 }) {
  const stroke = god.id === 'poseidon';
  return (
    <svg className="god-coin" viewBox="0 0 240 240" width={size} height={size} role="img" aria-label={`Moneda griega con ${god.name}`}>
      <defs>
        <radialGradient id="gc-disc" cx="50%" cy="38%" r="70%">
          <stop offset="0" stopColor="#2c2413" />
          <stop offset="1" stopColor="#0e0b06" />
        </radialGradient>
        <linearGradient id="gc-gold" gradientUnits="userSpaceOnUse" x1="60" y1="40" x2="200" y2="240">
          <stop offset="0" stopColor="#f7e6b6" />
          <stop offset="0.5" stopColor="#e2bf7a" />
          <stop offset="1" stopColor="#8a6526" />
        </linearGradient>
        <linearGradient id="gc-rim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f0d494" />
          <stop offset="1" stopColor="#6e5020" />
        </linearGradient>
        <linearGradient id="gc-shine" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0.35" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.22" />
          <stop offset="0.65" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id="gc-clip">
          <circle cx="120" cy="120" r="106" />
        </clipPath>
      </defs>

      <circle cx="120" cy="120" r="116" fill="url(#gc-rim)" className="gc-edge" />
      <circle cx="120" cy="120" r="110" fill="#16110a" />
      <circle cx="120" cy="120" r="106" fill="url(#gc-disc)" />
      <g className="gc-beads">
        {BEADS.map((i) => (
          <circle key={i} cx={120 + 99 * Math.cos((i / 64) * Math.PI * 2)} cy={120 + 99 * Math.sin((i / 64) * Math.PI * 2)} r="1.3" />
        ))}
      </g>

      <g clipPath="url(#gc-clip)">
        <path className={`gc-attr ${stroke ? 'is-line' : ''}`} d={ATTR[god.id] || ATTR.zeus} />
        <g className="gc-figure" transform="translate(6 6)">
          <g className="gc-bust">
<path d="M30 260 C34 230 58 210 92 198 C110 206 134 208 150 204 C176 212 196 226 206 260 Z"/><path d="M80 136 C80 160 84 182 82 200 L150 204 C146 196 144 186 146 176 Z"/><path d="M112.5 152.3A7 7 0 0 0 115.4 161.2A7 7 0 0 0 120.4 169.1A7 7 0 0 0 127.4 175.5A7 7 0 0 0 135.7 179.8A7 7 0 0 0 144.9 181.9A7 7 0 0 0 154.3 181.5A7 7 0 0 0 163.2 178.6A7 7 0 0 0 171.1 173.6A7 7 0 0 0 177.5 166.6L150 140Z"/><path d="M156.0 61.1A9 9 0 0 0 144.5 53.7A9 9 0 0 0 131.6 49.2A9 9 0 0 0 118.0 48.0A9 9 0 0 0 104.6 50.2A9 9 0 0 0 92.0 55.5A9 9 0 0 0 81.1 63.7A9 9 0 0 0 72.5 74.3A9 9 0 0 0 66.7 86.7A9 9 0 0 0 64.1 100.1A9 9 0 0 0 64.9 113.7A9 9 0 0 0 68.8 126.8A9 9 0 0 0 75.9 138.5A9 9 0 0 0 85.5 148.1L120 158Z"/><path d="M150 52 C166 60 174 76 176 92 C177 98 178 102 181 107 L193 125 C195 129 193 131 189 131 L183 132 C184 136 186 138 184 141 C182 143 182 145 184 147 C186 152 186 160 182 168 L150 172 L118 150 L110 100 Z"/>
</g>
<g className="gc-cut"><path d="M87 137a4.5 4.5 0 1 1 2-5.5"/><path d="M99 127a4.5 4.5 0 1 1 2-5.5"/><path d="M103 145a4.5 4.5 0 1 1 2-5.5"/><path d="M109 111a4.5 4.5 0 1 1 2-5.5"/><path d="M119 95a4.5 4.5 0 1 1 2-5.5"/><path d="M135 87a4.5 4.5 0 1 1 2-5.5"/><path d="M95 99a4.5 4.5 0 1 1 2-5.5"/><path d="M115 67a4.5 4.5 0 1 1 2-5.5"/><path d="M139 61a4.5 4.5 0 1 1 2-5.5"/><path d="M126 156c4 8 4 16 0 24"/><path d="M138 160c4 8 4 18 0 26"/><path d="M150 162c4 8 4 18 1 26"/><path d="M162 162c3 8 3 16 0 22"/><path d="M172 160c2 6 2 12 0 16"/>
<path d="M164 100c4-2 8-2 11 0"/><path d="M164 106c3-1 6-1 8 1"/><path d="M184 147c-6-1-11 1-15 5"/><path d="M48 236c20-10 40-14 56-12M120 222c16 6 34 6 48 0M168 214c10 8 18 18 22 30"/>
</g><g className="gc-laurel"><path transform="translate(78.7 133.0) rotate(205)" d="M0 0c3-4 9-5 13-2-3 4-9 5-13 2z"/><path transform="translate(78.7 133.0) rotate(275)" d="M0 0c3-4 9-5 13-2-3 4-9 5-13 2z"/><path transform="translate(74.2 122.6) rotate(218)" d="M0 0c3-4 9-5 13-2-3 4-9 5-13 2z"/><path transform="translate(74.2 122.6) rotate(288)" d="M0 0c3-4 9-5 13-2-3 4-9 5-13 2z"/><path transform="translate(72.1 111.5) rotate(231)" d="M0 0c3-4 9-5 13-2-3 4-9 5-13 2z"/><path transform="translate(72.1 111.5) rotate(301)" d="M0 0c3-4 9-5 13-2-3 4-9 5-13 2z"/><path transform="translate(72.6 100.2) rotate(244)" d="M0 0c3-4 9-5 13-2-3 4-9 5-13 2z"/><path transform="translate(72.6 100.2) rotate(314)" d="M0 0c3-4 9-5 13-2-3 4-9 5-13 2z"/><path transform="translate(75.6 89.3) rotate(257)" d="M0 0c3-4 9-5 13-2-3 4-9 5-13 2z"/><path transform="translate(75.6 89.3) rotate(327)" d="M0 0c3-4 9-5 13-2-3 4-9 5-13 2z"/><path transform="translate(81.0 79.3) rotate(270)" d="M0 0c3-4 9-5 13-2-3 4-9 5-13 2z"/><path transform="translate(81.0 79.3) rotate(340)" d="M0 0c3-4 9-5 13-2-3 4-9 5-13 2z"/><path transform="translate(88.5 70.8) rotate(283)" d="M0 0c3-4 9-5 13-2-3 4-9 5-13 2z"/><path transform="translate(88.5 70.8) rotate(353)" d="M0 0c3-4 9-5 13-2-3 4-9 5-13 2z"/><path transform="translate(97.8 64.3) rotate(296)" d="M0 0c3-4 9-5 13-2-3 4-9 5-13 2z"/><path transform="translate(97.8 64.3) rotate(366)" d="M0 0c3-4 9-5 13-2-3 4-9 5-13 2z"/><path transform="translate(108.2 59.9) rotate(309)" d="M0 0c3-4 9-5 13-2-3 4-9 5-13 2z"/><path transform="translate(108.2 59.9) rotate(379)" d="M0 0c3-4 9-5 13-2-3 4-9 5-13 2z"/><path transform="translate(119.4 58.1) rotate(322)" d="M0 0c3-4 9-5 13-2-3 4-9 5-13 2z"/><path transform="translate(119.4 58.1) rotate(392)" d="M0 0c3-4 9-5 13-2-3 4-9 5-13 2z"/><path transform="translate(130.7 58.8) rotate(335)" d="M0 0c3-4 9-5 13-2-3 4-9 5-13 2z"/><path transform="translate(130.7 58.8) rotate(405)" d="M0 0c3-4 9-5 13-2-3 4-9 5-13 2z"/><path transform="translate(141.5 62.0) rotate(348)" d="M0 0c3-4 9-5 13-2-3 4-9 5-13 2z"/><path transform="translate(141.5 62.0) rotate(418)" d="M0 0c3-4 9-5 13-2-3 4-9 5-13 2z"/><path className="gc-band" d="M78.7 133.0A50 50 0 0 1 147.0 64.7"/></g>
        </g>
        <rect className="gc-shine" x="-240" y="0" width="240" height="240" fill="url(#gc-shine)" />
      </g>
    </svg>
  );
}
