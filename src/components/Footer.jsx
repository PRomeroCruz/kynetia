import Logo from './Logo.jsx';
import pkg from '../../package.json';

export default function Footer() {
  return (
    <footer className="foot">
      <div className="foot-in">
        <span className="foot-brand">
          <Logo size={30} /> Kynetia
        </span>
        <span>Entrena. Registra. Evoluciona.</span>
        <span>
          v{pkg.version} · TFG DAW · Pablo Romero Cruz
        </span>
      </div>
    </footer>
  );
}
