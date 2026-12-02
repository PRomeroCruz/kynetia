/* Lluvia de confeti dorado para celebrar (se quita sola) */
const COLORS = ['var(--g1)', 'var(--g2)', 'var(--g3)', 'var(--blue)', 'var(--ok)'];

export default function Confetti({ pieces = 36 }) {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: pieces }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            background: COLORS[i % COLORS.length],
            animationDelay: `${(i % 9) * 0.06}s`,
            animationDuration: `${1.6 + ((i * 7) % 10) / 10}s`,
            '--x': `${((i * 53) % 120) - 60}px`,
            '--r': `${(i * 97) % 720}deg`
          }}
        />
      ))}
    </div>
  );
}
