/* Barra de progreso de un macronutriente */
export default function Meter({ label, value, target, unit = 'g', tone }) {
  const pct = target ? Math.min(100, (value / target) * 100) : 0;
  const over = target && value > target * 1.1;
  return (
    <div className={`meter ${tone ? `tone-${tone}` : ''}`}>
      <div className="meter-top">
        <span>{label}</span>
        <span className="num">
          <b>{Math.round(value)}</b> / {target ? Math.round(target) : '—'} {unit}
        </span>
      </div>
      <div className="meter-track">
        <i className={over ? 'over' : ''} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
