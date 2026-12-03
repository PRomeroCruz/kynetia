/* =========================================================
   Medallas de los dioses: cada dios con su símbolo clásico
   (rayo, tridente, lechuza, maza, lira, escudo, arco, caduceo,
   corona de laurel, martillo y yunque, diadema, bidente)
   en línea dorada sobre un disco de bronce. Dibujo propio.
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

/* Símbolos (SVG fijo escrito aquí, sin datos del usuario) */
const SYM = {
  zeus: `<path class="f" d="M108 46L80 104h18l-12 50 36-64h-19l15-44z"/>`,
  poseidon: `<path class="l" d="M100 66V156"/><path class="l" d="M76 54v18c0 12 10 20 24 20s24-8 24-20V54"/><path class="f" d="M100 40l-6 14h12zM76 42l-5 13h10zM124 42l-5 13h10z"/><path class="l" d="M100 52v40"/><path class="l t" d="M92 150h16"/>`,
  atenea: `<path class="l" d="M74 78c0-16 12-26 26-26s26 10 26 26v34c0 18-12 30-26 30s-26-12-26-30z"/><path class="l" d="M74 62l-6-12 14 8M126 62l6-12-14 8"/><circle class="l" cx="89" cy="82" r="9"/><circle class="l" cx="111" cy="82" r="9"/><circle class="f" cx="89" cy="82" r="3.5"/><circle class="f" cx="111" cy="82" r="3.5"/><path class="f" d="M100 90l-4 6h8z"/><path class="l t" d="M88 108c4 3 8 3 12 0 4 3 8 3 12 0M88 118c4 3 8 3 12 0 4 3 8 3 12 0M92 128c3 2 5 2 8 0 3 2 5 2 8 0"/><path class="l" d="M86 142l-4 10M114 142l4 10"/>`,
  heracles: `<path class="l" d="M118 50c8 0 14 8 12 16l-30 80c-2 6-10 6-12 0l12-84c2-8 10-12 18-12z"/><path class="l t" d="M114 66l6 4M108 84l6 4M102 102l6 4M96 120l6 4"/><circle class="f" cx="120" cy="58" r="3"/>`,
  apolo: `<path class="l" d="M80 64c-10-6-18 2-14 14l8 26c2 8 2 18-2 26h56c-4-8-4-18-2-26l8-26c4-12-4-20-14-14"/><path class="l" d="M80 64c4 10 4 20 2 30M120 64c-4 10-4 20-2 30"/><path class="l" d="M82 94h36"/><path class="l t" d="M90 94v36M100 94v36M110 94v36"/><path class="l" d="M76 140h48"/>`,
  ares: `<circle class="l" cx="100" cy="104" r="34"/><circle class="l t" cx="100" cy="104" r="24"/><path class="f" d="M100 86l5 12h12l-10 8 4 12-11-7-11 7 4-12-10-8h12z"/><path class="l" d="M64 150L136 58"/><path class="f" d="M136 58l-2 14-8-6z"/>`,
  artemisa: `<path class="l" d="M74 54c22 16 22 84 0 100"/><path class="l t" d="M74 54L74 154"/><path class="l" d="M68 104h70"/><path class="f" d="M140 104l-12-6v12z"/><path class="l t" d="M70 100l-4-4M70 108l-4 4"/><path class="f" d="M118 50a18 18 0 1 0 14 30 14 14 0 1 1-14-30z"/>`,
  hermes: `<path class="l" d="M100 58V156"/><circle class="f" cx="100" cy="52" r="6"/><path class="l" d="M100 66c-14-10-28-8-34-2 10 0 18 2 26 8M100 66c14-10 28-8 34-2-10 0-18 2-26 8"/><path class="l" d="M100 80c-12 6-12 16 0 20s12 14 0 20-12 14 0 20M100 80c12 6 12 16 0 20s-12 14 0 20 12 14 0 20"/>`,
  nike: `<path class="l t" d="M100 142A34 34 0 0 1 76 82M100 142A34 34 0 0 0 124 82"/><path class="f" transform="translate(88.4 76.1) rotate(310)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(88.4 76.1) rotate(370)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(77.5 82.5) rotate(289)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(77.5 82.5) rotate(349)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(69.7 92.5) rotate(267)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(69.7 92.5) rotate(327)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(66.2 104.6) rotate(246)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(66.2 104.6) rotate(306)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(67.3 117.2) rotate(224)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(67.3 117.2) rotate(284)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(72.9 128.5) rotate(203)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(72.9 128.5) rotate(263)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(82.3 137.0) rotate(181)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(82.3 137.0) rotate(241)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(94.1 141.5) rotate(160)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(94.1 141.5) rotate(220)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(111.6 76.1) rotate(-10)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(111.6 76.1) rotate(50)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(122.5 82.5) rotate(11)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(122.5 82.5) rotate(71)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(130.3 92.5) rotate(33)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(130.3 92.5) rotate(93)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(133.8 104.6) rotate(54)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(133.8 104.6) rotate(114)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(132.7 117.2) rotate(76)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(132.7 117.2) rotate(136)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(127.1 128.5) rotate(97)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(127.1 128.5) rotate(157)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(117.7 137.0) rotate(119)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(117.7 137.0) rotate(179)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(105.9 141.5) rotate(140)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" transform="translate(105.9 141.5) rotate(200)" d="M0 0c3-4 9-6 14-3-3 4-9 6-14 3z"/><path class="f" d="M94 142l6-6 6 6-6 6z"/><path class="l t" d="M96 146l-6 10M104 146l6 10"/>`,
  hefesto: `<path class="l" d="M64 128h56l-8 10h-6l4 10h8v6H70v-6h8l4-10h-6z"/><path class="l" d="M64 128c-6 0-10-4-10-8h30"/><path class="l" d="M110 52l26 26"/><path class="l" d="M118 60l-30 30"/><rect class="l" x="102" y="44" width="22" height="14" rx="2" transform="rotate(45 113 51)"/>`,
  hera: `<path class="l" d="M64 128l6-48 16 20 14-30 14 30 16-20 6 48z"/><path class="l" d="M64 128h72M66 140h68"/><circle class="f" cx="70" cy="76" r="4"/><circle class="f" cx="100" cy="66" r="5"/><circle class="f" cx="130" cy="76" r="4"/><circle class="f" cx="100" cy="116" r="5"/><circle class="l t" cx="82" cy="116" r="3"/><circle class="l t" cx="118" cy="116" r="3"/>`,
  hades: `<path class="l" d="M100 76V156"/><path class="l" d="M84 50v18c0 8 6 12 16 12s16-4 16-12V50"/><path class="f" d="M84 40l-5 12h10zM116 40l-5 12h10z"/><path class="l t" d="M92 150h16"/><path class="f" d="M100 92a10 10 0 1 0 .1 0z" opacity=".0"/>`,
};

const TICKS = Array.from({ length: 60 }, (_, i) => (i * 6 * Math.PI) / 180);

export default function GodMedal({ god = GODS[0], size = 220 }) {
  const n = typeof size === 'number' ? size : undefined;
  return (
    <svg className="god-medal" viewBox="0 0 200 200" width={n || '100%'} height={n || '100%'} role="img" aria-label={`Medalla de ${god.name}`}>
      <defs>
        <linearGradient id="mg" gradientUnits="userSpaceOnUse" x1="50" y1="40" x2="150" y2="160">
          <stop offset="0" stopColor="#f7e6b6" />
          <stop offset="0.55" style={{ stopColor: 'var(--accent)' }} />
          <stop offset="1" stopColor="#a77e36" />
        </linearGradient>
        <radialGradient id="md" cx="50%" cy="35%" r="70%">
          <stop offset="0" stopColor="#2a2214" />
          <stop offset="1" stopColor="#0d0b08" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="100" r="97" className="m-ring" />
      <circle cx="100" cy="100" r="80" className="m-disc" />
      <g className="m-ticks">
        {TICKS.map((a) => (
          <path key={a} d={`M${100 + 92 * Math.cos(a)} ${100 + 92 * Math.sin(a)}L${100 + 86 * Math.cos(a)} ${100 + 86 * Math.sin(a)}`} />
        ))}
      </g>
      <circle cx="100" cy="100" r="80" className="m-ring2" />
      <circle cx="100" cy="100" r="74" className="m-ring3" />
      <g key={god.id} className="m-sym" dangerouslySetInnerHTML={{ __html: SYM[god.id] || SYM.zeus }} />
    </svg>
  );
}
