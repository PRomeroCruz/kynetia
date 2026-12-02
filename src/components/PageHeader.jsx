import Icon from './Icon.jsx';
import { formatLong, greeting, today } from '../lib/dates.js';
import { useStore } from '../store/StoreContext.jsx';

/* Cabecera común de cada sección: fecha, título y descripción */
export default function PageHeader({ section }) {
  const { state } = useStore();
  const title = section.id === 'hoy' ? `${greeting()}${state.settings.nombre ? `, ${state.settings.nombre}` : ''}` : section.label;
  return (
    <header className="page-head">
      <span className="page-icon" aria-hidden="true">
        <Icon name={section.icon} size={22} />
      </span>
      <div>
        <p className="page-date">{formatLong(today())}</p>
        <h1>{title}</h1>
        <p className="page-sub">{section.sub}</p>
      </div>
    </header>
  );
}
