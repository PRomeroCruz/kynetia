import { useEffect, useState } from 'react';

/* =========================================================
   Estatuas de los dioses griegos de cuerpo entero, en el dorado
   de la app: cada uno con su postura, su ropa y su atributo, sobre
   pedestal y con un círculo de líneas detrás. Dibujo propio en SVG.
   ========================================================= */

export const GODS = [
  { id: 'zeus', greek: 'ΖΕΥΣ', name: 'Zeus', role: 'Rey de los dioses: disciplina y mando' },
  { id: 'atenea', greek: 'ΑΘΗΝΑ', name: 'Atenea', role: 'Sabiduría y estrategia: entrena con cabeza' },
  { id: 'heracles', greek: 'ΗΡΑΚΛΗΣ', name: 'Heracles', role: 'Doce trabajos: fuerza y constancia' },
  { id: 'apolo', greek: 'ΑΠΟΛΛΩΝ', name: 'Apolo', role: 'Luz y armonía: técnica limpia' },
  { id: 'ares', greek: 'ΑΡΗΣ', name: 'Ares', role: 'Dios de la guerra: coraje en cada serie' },
  { id: 'artemisa', greek: 'ΑΡΤΕΜΙΣ', name: 'Ártemis', role: 'Cazadora: paciencia y puntería' },
  { id: 'poseidon', greek: 'ΠΟΣΕΙΔΩΝ', name: 'Poseidón', role: 'Señor del mar: aguante y temple' },
  { id: 'hermes', greek: 'ΕΡΜΗΣ', name: 'Hermes', role: 'Mensajero veloz: ritmo y agilidad' },
  { id: 'nike', greek: 'ΝΙΚΗ', name: 'Nike', role: 'Diosa de la victoria: el premio al esfuerzo' },
  { id: 'hefesto', greek: 'ΗΦΑΙΣΤΟΣ', name: 'Hefesto', role: 'El herrero: el trabajo forja el cuerpo' },
  { id: 'hera', greek: 'ΗΡΑ', name: 'Hera', role: 'Reina del Olimpo: compromiso y constancia' },
  { id: 'hades', greek: 'ΑΙΔΗΣ', name: 'Hades', role: 'Señor del inframundo: dominar el cansancio' },
];

const STRIPES = Array.from({ length: 30 }, (_, i) => 26 + i * 6);

/* Cada dios en su archivo: solo se descarga el que se ve */
const LOAD = {
  zeus: () => import('../data/gods/zeus.js'),
  atenea: () => import('../data/gods/atenea.js'),
  heracles: () => import('../data/gods/heracles.js'),
  apolo: () => import('../data/gods/apolo.js'),
  ares: () => import('../data/gods/ares.js'),
  artemisa: () => import('../data/gods/artemisa.js'),
  poseidon: () => import('../data/gods/poseidon.js'),
  hermes: () => import('../data/gods/hermes.js'),
  nike: () => import('../data/gods/nike.js'),
  hefesto: () => import('../data/gods/hefesto.js'),
  hera: () => import('../data/gods/hera.js'),
  hades: () => import('../data/gods/hades.js'),
};
const cache = {};

/* El dibujo es un texto SVG fijo escrito aquí (no viene del usuario), por eso se puede insertar tal cual */
export default function GodStatue({ god = GODS[0], size = 240 }) {
  const h = typeof size === 'number' ? size : undefined;
  const id = LOAD[god.id] ? god.id : 'zeus';
  const [fig, setFig] = useState(() => cache[id] || null);
  useEffect(() => {
    let alive = true;
    if (cache[id]) setFig(cache[id]);
    else
      LOAD[id]()
        .then((m) => {
          cache[id] = m.default;
          if (alive) setFig(m.default);
        })
        .catch(() => {});
    return () => {
      alive = false;
    };
  }, [id]);
  return (
    <svg className="god-statue" viewBox="0 0 200 290" width={h ? (h * 200) / 290 : '100%'} height={h || '100%'} role="img" aria-label={`Estatua de ${god.name}`}>
      <defs>
        <linearGradient id="st-gold" gradientUnits="userSpaceOnUse" x1="40" y1="0" x2="170" y2="290">
          <stop offset="0" stopColor="#f7e6b6" />
          <stop offset="0.5" style={{ stopColor: 'var(--accent)' }} />
          <stop offset="1" stopColor="#9a7230" />
        </linearGradient>
        <clipPath id="st-c">
          <circle cx="100" cy="112" r="88" />
        </clipPath>
      </defs>
      {/* Fondo común a todos: disco, líneas horizontales y aros */}
      <circle cx="100" cy="112" r="88" className="st-disc" />
      <g className="st-halo" clipPath="url(#st-c)">
        {STRIPES.map((y) => (
          <rect key={y} x="10" y={y} width="180" height="2" rx="1" />
        ))}
      </g>
      <circle cx="100" cy="112" r="88" className="st-ring" />
      <circle cx="100" cy="112" r="93" className="st-ring2" />
      {fig && <g key={id} className="st-wrap" dangerouslySetInnerHTML={{ __html: fig }} />}
    </svg>
  );
}
