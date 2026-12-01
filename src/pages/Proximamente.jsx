import Icon from '../components/Icon.jsx';

/* Pantalla temporal para las secciones que se construyen en fases posteriores. */
export default function Proximamente({ section }) {
  return (
    <section className="soon">
      <div className="soon-icon">
        <Icon name={section.icon} size={34} />
      </div>
      <p className="soon-phase">Fase {section.phase}</p>
      <h1>{section.label}</h1>
      <p className="soon-desc">{section.desc}</p>
      <a className="btn-grad" href="#inicio">
        Volver al inicio
      </a>
    </section>
  );
}
