/* =========================================================
   Estatua de un dios griego de cuerpo entero, en el dorado de la
   app: figura sobre pedestal, con túnica, barba y su atributo
   (rayo de Zeus, tridente de Poseidón, maza de Heracles), y un
   círculo de líneas detrás. Dibujo propio en SVG.
   ========================================================= */

export const GODS = [
  { id: 'zeus', greek: 'ΖΕΥΣ', name: 'Zeus', role: 'Rey de los dioses: disciplina y mando' },
  { id: 'herakles', greek: 'ΗΡΑΚΛΗΣ', name: 'Heracles', role: 'Doce trabajos: fuerza y constancia' },
  { id: 'poseidon', greek: 'ΠΟΣΕΙΔΩΝ', name: 'Poseidón', role: 'Señor del mar: aguante y temple' }
];

const FIG = {
  zeus: `<circle cx="100" cy="112" r="88" class="st-disc"/><g class="st-halo" clip-path="url(#st-c)"><rect x="10" y="24" width="180" height="2.2" rx="1"/><rect x="10" y="30" width="180" height="2.2" rx="1"/><rect x="10" y="36" width="180" height="2.2" rx="1"/><rect x="10" y="42" width="180" height="2.2" rx="1"/><rect x="10" y="48" width="180" height="2.2" rx="1"/><rect x="10" y="54" width="180" height="2.2" rx="1"/><rect x="10" y="60" width="180" height="2.2" rx="1"/><rect x="10" y="66" width="180" height="2.2" rx="1"/><rect x="10" y="72" width="180" height="2.2" rx="1"/><rect x="10" y="78" width="180" height="2.2" rx="1"/><rect x="10" y="84" width="180" height="2.2" rx="1"/><rect x="10" y="90" width="180" height="2.2" rx="1"/><rect x="10" y="96" width="180" height="2.2" rx="1"/><rect x="10" y="102" width="180" height="2.2" rx="1"/><rect x="10" y="108" width="180" height="2.2" rx="1"/><rect x="10" y="114" width="180" height="2.2" rx="1"/><rect x="10" y="120" width="180" height="2.2" rx="1"/><rect x="10" y="126" width="180" height="2.2" rx="1"/><rect x="10" y="132" width="180" height="2.2" rx="1"/><rect x="10" y="138" width="180" height="2.2" rx="1"/><rect x="10" y="144" width="180" height="2.2" rx="1"/><rect x="10" y="150" width="180" height="2.2" rx="1"/><rect x="10" y="156" width="180" height="2.2" rx="1"/><rect x="10" y="162" width="180" height="2.2" rx="1"/><rect x="10" y="168" width="180" height="2.2" rx="1"/><rect x="10" y="174" width="180" height="2.2" rx="1"/><rect x="10" y="180" width="180" height="2.2" rx="1"/><rect x="10" y="186" width="180" height="2.2" rx="1"/><rect x="10" y="192" width="180" height="2.2" rx="1"/><rect x="10" y="198" width="180" height="2.2" rx="1"/></g><circle cx="100" cy="112" r="88" class="st-ring"/>
<g class="st-figure"><path d="M150 28V262" class="st-staff"/><circle cx="150" cy="24" r="6" fill="url(#st-gold)"/><g class="st-body"><path d="M86 46c0-14 6-22 14-22s14 8 14 22c0 10-4 16-7 19l-7 3-7-3c-3-3-7-9-7-19z"/>
<path d="M86 50a5 5 0 0 1 1-6a5 5 0 0 1 3-8a5 5 0 0 1 6-6a5 5 0 0 1 7-2a5 5 0 0 1 7 2a5 5 0 0 1 6 6a5 5 0 0 1 3 8a5 5 0 0 1-1 6c-3-6-7-9-12-10-4 2-10 2-14 0-5 1-9 4-12 10z" class="st-hair"/><path d="M86 54c0 6 0 10 2 14a4 4 0 0 0 4 6a4 4 0 0 0 8 4a4 4 0 0 0 8-4a4 4 0 0 0 4-6c2-4 2-8 2-14c-3 6-7 9-14 9s-11-3-14-9z" class="st-beard"/><path d="M93 70h14l2 8c10 1 22 4 26 9l1 5c-2 14-6 28-10 40l-4 12H82l-4-12c-4-12-8-26-11-40l1-5c4-5 16-8 26-9z"/><path d="M80 138h42c4 26 8 60 12 96l4 28H62l4-28c4-36 10-70 14-96z"/>
<path d="M78 96c14 8 32 12 52-2l2 10c-16 20-40 28-56 30z"/><path d="M74 262h18v6H70zM108 262h18l4 6h-22z"/></g><path d="M70 90C66 104 64 118 66 132C67 142 70 150 72 156" fill="none" stroke="#14100a" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/><path d="M70 90C66 104 64 118 66 132C67 142 70 150 72 156" fill="none" stroke="url(#st-gold)" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><path d="M130 90C140 98 146 106 148 112C150 104 150 96 150 88" fill="none" stroke="#14100a" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/><path d="M130 90C140 98 146 106 148 112C150 104 150 96 150 88" fill="none" stroke="url(#st-gold)" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><path d="M82 128l-12 24h9l-13 32 23-36h-9l9-20z" class="st-attr"/><g class="st-body"><circle cx="72" cy="158" r="7"/><circle cx="150" cy="86" r="7"/></g><rect x="54" y="268" width="92" height="10" rx="2" class="st-base"/><rect x="60" y="278" width="80" height="6" rx="2" class="st-base"/><g class="st-cut">
<path d="M87 40q13-6 26 0M90 34c2-2 5-2 6 1M100 31c2-2 5-2 6 1M106 37c2-2 5-1 5 2"/>
<path d="M93 46h5M102 46h5M100 47v6"/>
<path d="M95 66c1 4 2 7 3 10M105 66c-1 4-2 7-3 10M100 66v12"/>
<path d="M86 100q7 6 14 0q7 6 14 0M100 104v8M93 118h14M94 126h12"/>
<path d="M78 96c14 8 32 12 52-2M76 134c16-2 40-10 56-30M86 114c14 3 28-1 40-11"/>
<path d="M90 150c-2 30-6 70-10 108M100 146c0 34 0 74-2 112M111 150c4 30 8 70 12 108M120 142c4 22 7 46 9 70"/>
</g></g>`,
  poseidon: `<circle cx="100" cy="112" r="88" class="st-disc"/><g class="st-halo" clip-path="url(#st-c)"><rect x="10" y="24" width="180" height="2.2" rx="1"/><rect x="10" y="30" width="180" height="2.2" rx="1"/><rect x="10" y="36" width="180" height="2.2" rx="1"/><rect x="10" y="42" width="180" height="2.2" rx="1"/><rect x="10" y="48" width="180" height="2.2" rx="1"/><rect x="10" y="54" width="180" height="2.2" rx="1"/><rect x="10" y="60" width="180" height="2.2" rx="1"/><rect x="10" y="66" width="180" height="2.2" rx="1"/><rect x="10" y="72" width="180" height="2.2" rx="1"/><rect x="10" y="78" width="180" height="2.2" rx="1"/><rect x="10" y="84" width="180" height="2.2" rx="1"/><rect x="10" y="90" width="180" height="2.2" rx="1"/><rect x="10" y="96" width="180" height="2.2" rx="1"/><rect x="10" y="102" width="180" height="2.2" rx="1"/><rect x="10" y="108" width="180" height="2.2" rx="1"/><rect x="10" y="114" width="180" height="2.2" rx="1"/><rect x="10" y="120" width="180" height="2.2" rx="1"/><rect x="10" y="126" width="180" height="2.2" rx="1"/><rect x="10" y="132" width="180" height="2.2" rx="1"/><rect x="10" y="138" width="180" height="2.2" rx="1"/><rect x="10" y="144" width="180" height="2.2" rx="1"/><rect x="10" y="150" width="180" height="2.2" rx="1"/><rect x="10" y="156" width="180" height="2.2" rx="1"/><rect x="10" y="162" width="180" height="2.2" rx="1"/><rect x="10" y="168" width="180" height="2.2" rx="1"/><rect x="10" y="174" width="180" height="2.2" rx="1"/><rect x="10" y="180" width="180" height="2.2" rx="1"/><rect x="10" y="186" width="180" height="2.2" rx="1"/><rect x="10" y="192" width="180" height="2.2" rx="1"/><rect x="10" y="198" width="180" height="2.2" rx="1"/></g><circle cx="100" cy="112" r="88" class="st-ring"/>
<g class="st-figure"><path d="M150 40V262" class="st-staff"/><path d="M136 18v14q0 10 14 10t14-10V18M150 14v28M136 18l-3 5M164 18l3 5M150 14l-3 5" class="st-staff thin"/><g class="st-body"><path d="M86 46c0-14 6-22 14-22s14 8 14 22c0 10-4 16-7 19l-7 3-7-3c-3-3-7-9-7-19z"/>
<path d="M86 50a5 5 0 0 1 1-6a5 5 0 0 1 3-8a5 5 0 0 1 6-6a5 5 0 0 1 7-2a5 5 0 0 1 7 2a5 5 0 0 1 6 6a5 5 0 0 1 3 8a5 5 0 0 1-1 6c-3-6-7-9-12-10-4 2-10 2-14 0-5 1-9 4-12 10z" class="st-hair"/><path d="M86 54c0 6 0 10 2 14a4 4 0 0 0 4 6a4 4 0 0 0 8 4a4 4 0 0 0 8-4a4 4 0 0 0 4-6c2-4 2-8 2-14c-3 6-7 9-14 9s-11-3-14-9z" class="st-beard"/><path d="M93 70h14l2 8c10 1 22 4 26 9l1 5c-2 14-6 28-10 40l-4 12H82l-4-12c-4-12-8-26-11-40l1-5c4-5 16-8 26-9z"/><path d="M80 138h42c4 26 8 60 12 96l4 28H62l4-28c4-36 10-70 14-96z"/>
<path d="M78 96c14 8 32 12 52-2l2 10c-16 20-40 28-56 30z"/><path d="M74 262h18v6H70zM108 262h18l4 6h-22z"/></g><path d="M70 90C66 104 64 118 66 132C67 142 70 150 72 156" fill="none" stroke="#14100a" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/><path d="M70 90C66 104 64 118 66 132C67 142 70 150 72 156" fill="none" stroke="url(#st-gold)" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><path d="M130 90C140 98 146 106 148 112C150 104 150 96 150 88" fill="none" stroke="#14100a" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/><path d="M130 90C140 98 146 106 148 112C150 104 150 96 150 88" fill="none" stroke="url(#st-gold)" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><g class="st-body"><circle cx="72" cy="158" r="7"/><circle cx="150" cy="86" r="7"/></g><rect x="54" y="268" width="92" height="10" rx="2" class="st-base"/><rect x="60" y="278" width="80" height="6" rx="2" class="st-base"/><g class="st-cut">
<path d="M87 40q13-6 26 0M90 34c2-2 5-2 6 1M100 31c2-2 5-2 6 1M106 37c2-2 5-1 5 2"/>
<path d="M93 46h5M102 46h5M100 47v6"/>
<path d="M95 66c1 4 2 7 3 10M105 66c-1 4-2 7-3 10M100 66v12"/>
<path d="M86 100q7 6 14 0q7 6 14 0M100 104v8M93 118h14M94 126h12"/>
<path d="M78 96c14 8 32 12 52-2M76 134c16-2 40-10 56-30M86 114c14 3 28-1 40-11"/>
<path d="M90 150c-2 30-6 70-10 108M100 146c0 34 0 74-2 112M111 150c4 30 8 70 12 108M120 142c4 22 7 46 9 70"/>
</g></g>`,
  herakles: `<circle cx="100" cy="112" r="88" class="st-disc"/><g class="st-halo" clip-path="url(#st-c)"><rect x="10" y="24" width="180" height="2.2" rx="1"/><rect x="10" y="30" width="180" height="2.2" rx="1"/><rect x="10" y="36" width="180" height="2.2" rx="1"/><rect x="10" y="42" width="180" height="2.2" rx="1"/><rect x="10" y="48" width="180" height="2.2" rx="1"/><rect x="10" y="54" width="180" height="2.2" rx="1"/><rect x="10" y="60" width="180" height="2.2" rx="1"/><rect x="10" y="66" width="180" height="2.2" rx="1"/><rect x="10" y="72" width="180" height="2.2" rx="1"/><rect x="10" y="78" width="180" height="2.2" rx="1"/><rect x="10" y="84" width="180" height="2.2" rx="1"/><rect x="10" y="90" width="180" height="2.2" rx="1"/><rect x="10" y="96" width="180" height="2.2" rx="1"/><rect x="10" y="102" width="180" height="2.2" rx="1"/><rect x="10" y="108" width="180" height="2.2" rx="1"/><rect x="10" y="114" width="180" height="2.2" rx="1"/><rect x="10" y="120" width="180" height="2.2" rx="1"/><rect x="10" y="126" width="180" height="2.2" rx="1"/><rect x="10" y="132" width="180" height="2.2" rx="1"/><rect x="10" y="138" width="180" height="2.2" rx="1"/><rect x="10" y="144" width="180" height="2.2" rx="1"/><rect x="10" y="150" width="180" height="2.2" rx="1"/><rect x="10" y="156" width="180" height="2.2" rx="1"/><rect x="10" y="162" width="180" height="2.2" rx="1"/><rect x="10" y="168" width="180" height="2.2" rx="1"/><rect x="10" y="174" width="180" height="2.2" rx="1"/><rect x="10" y="180" width="180" height="2.2" rx="1"/><rect x="10" y="186" width="180" height="2.2" rx="1"/><rect x="10" y="192" width="180" height="2.2" rx="1"/><rect x="10" y="198" width="180" height="2.2" rx="1"/></g><circle cx="100" cy="112" r="88" class="st-ring"/>
<g class="st-figure"><g class="st-body"><path d="M86 46c0-14 6-22 14-22s14 8 14 22c0 10-4 16-7 19l-7 3-7-3c-3-3-7-9-7-19z"/>
<path d="M86 50a5 5 0 0 1 1-6a5 5 0 0 1 3-8a5 5 0 0 1 6-6a5 5 0 0 1 7-2a5 5 0 0 1 7 2a5 5 0 0 1 6 6a5 5 0 0 1 3 8a5 5 0 0 1-1 6c-3-6-7-9-12-10-4 2-10 2-14 0-5 1-9 4-12 10z" class="st-hair"/><path d="M86 54c0 6 0 10 2 14a4 4 0 0 0 4 6a4 4 0 0 0 8 4a4 4 0 0 0 8-4a4 4 0 0 0 4-6c2-4 2-8 2-14c-3 6-7 9-14 9s-11-3-14-9z" class="st-beard"/><path d="M93 70h14l2 8c10 1 22 4 26 9l1 5c-2 14-6 28-10 40l-4 12H82l-4-12c-4-12-8-26-11-40l1-5c4-5 16-8 26-9z"/><path d="M80 138h42c4 26 8 60 12 96l4 28H62l4-28c4-36 10-70 14-96z"/>
<path d="M78 96c14 8 32 12 52-2l2 10c-16 20-40 28-56 30z"/><path d="M74 262h18v6H70zM108 262h18l4 6h-22z"/></g><path d="M70 90C66 104 64 118 66 132C67 142 70 150 72 156" fill="none" stroke="#14100a" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/><path d="M70 90C66 104 64 118 66 132C67 142 70 150 72 156" fill="none" stroke="url(#st-gold)" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><path d="M130 90C142 102 146 116 140 128C136 134 130 136 126 136" fill="none" stroke="#14100a" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/><path d="M130 90C142 102 146 116 140 128C136 134 130 136 126 136" fill="none" stroke="url(#st-gold)" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><path d="M68 150c-3 0-5 2-5 5l-7 92c-1 9 19 9 19 0l-3-92c0-3-2-5-4-5z" class="st-attr"/><g class="st-knots"><circle cx="61" cy="200" r="2.5"/><circle cx="73" cy="222" r="2.5"/><circle cx="62" cy="236" r="2.5"/><circle cx="70" cy="180" r="2"/></g><g class="st-body"><circle cx="72" cy="158" r="7"/><circle cx="126" cy="136" r="7"/></g><rect x="54" y="268" width="92" height="10" rx="2" class="st-base"/><rect x="60" y="278" width="80" height="6" rx="2" class="st-base"/><g class="st-cut">
<path d="M87 40q13-6 26 0M90 34c2-2 5-2 6 1M100 31c2-2 5-2 6 1M106 37c2-2 5-1 5 2"/>
<path d="M93 46h5M102 46h5M100 47v6"/>
<path d="M95 66c1 4 2 7 3 10M105 66c-1 4-2 7-3 10M100 66v12"/>
<path d="M86 100q7 6 14 0q7 6 14 0M100 104v8M93 118h14M94 126h12"/>
<path d="M78 96c14 8 32 12 52-2M76 134c16-2 40-10 56-30M86 114c14 3 28-1 40-11"/>
<path d="M90 150c-2 30-6 70-10 108M100 146c0 34 0 74-2 112M111 150c4 30 8 70 12 108M120 142c4 22 7 46 9 70"/>
</g></g>`,
};

/* El dibujo es un texto SVG fijo escrito aquí (no viene del usuario), por eso se puede insertar tal cual */
export default function GodStatue({ god = GODS[0], size = 240 }) {
  const h = typeof size === 'number' ? size : undefined;
  return (
    <svg
      className="god-statue"
      viewBox="0 0 200 290"
      width={h ? (h * 200) / 290 : '100%'}
      height={h || '100%'}
      role="img"
      aria-label={`Estatua de ${god.name}`}
    >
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
      <g key={god.id} className="st-wrap" dangerouslySetInnerHTML={{ __html: FIG[god.id] || FIG.zeus }} />
    </svg>
  );
}
