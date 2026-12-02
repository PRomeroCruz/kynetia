/* =========================================================
   Emblemas de la antigua Grecia (dibujos propios en SVG):
   casco corintio, corona de laurel y escudo espartano.
   Se usan como símbolo de constancia y disciplina.
   ========================================================= */

function Helmet() {
  return (
    <>
      {/* Penacho */}
      <path className="em-soft" d="M34 34C34 14 48 4 60 4s26 10 26 30c-6-6-14-9-26-9s-20 3-26 9z" />
      <path d="M40 28c4-12 12-18 20-18M80 28c-4-12-12-18-20-18M60 6v20" />
      {/* Casco con la abertura en T */}
      <path
        className="em-fill"
        fillRule="evenodd"
        d="M60 22C38 22 24 38 24 60v30c0 9 6 14 14 14h44c8 0 14-5 14-14V60c0-22-14-38-36-38zM36 60h48c2 0 3 1 3 3v5c0 2-1 3-3 3l-15 2-2 31H53l-2-31-15-2c-2 0-3-1-3-3v-5c0-2 1-3 3-3z"
      />
      <path d="M30 84c6 2 10 8 12 16M90 84c-6 2-10 8-12 16M40 44c6-6 13-8 20-8s14 2 20 8" />
    </>
  );
}

function Laurel() {
  const leaves = [0, 1, 2, 3, 4, 5];
  return (
    <>
      <path d="M60 108C30 100 16 76 20 44M60 108c30-8 44-32 40-64" />
      {leaves.map((i) => {
        const t = i / 5;
        const ly = 100 - t * 56;
        const lx = 34 - t * 12 + (i === 0 ? 6 : 0);
        return (
          <g key={i}>
            <ellipse className="em-fill" cx={lx} cy={ly} rx="9" ry="4.2" transform={`rotate(${-40 + t * 70} ${lx} ${ly})`} />
            <ellipse className="em-fill" cx={120 - lx} cy={ly} rx="9" ry="4.2" transform={`rotate(${40 - t * 70} ${120 - lx} ${ly})`} />
          </g>
        );
      })}
      <path d="M54 110l6-6 6 6" />
    </>
  );
}

function Shield() {
  return (
    <>
      <circle className="em-fill" cx="60" cy="60" r="44" />
      <circle cx="60" cy="60" r="36" />
      {/* Lambda de Lacedemonia */}
      <path className="em-strong" d="M42 82L60 36l18 46" />
    </>
  );
}

const KINDS = { casco: Helmet, laurel: Laurel, escudo: Shield };

export default function Emblem({ kind = 'casco', size = 64, className = '', title }) {
  const Art = KINDS[kind] || Helmet;
  return (
    <svg className={`emblem ${className}`} viewBox="0 0 120 120" width={size} height={size} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <Art />
    </svg>
  );
}
