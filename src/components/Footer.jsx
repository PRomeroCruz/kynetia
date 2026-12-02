import Logo from './Logo.jsx';

/* Pie de página: marca a la izquierda y el enlace legal (obligatorio) a la derecha */
export default function Footer() {
  return (
    <footer className="foot">
      <div className="foot-in">
        <a className="foot-brand" href="#hoy" aria-label="Kynetia, ir a Hoy">
          <Logo size={26} /> Kynetia
        </a>
        <span className="foot-legal">
          © {new Date().getFullYear()} Kynetia · <a href="#privacidad">Privacidad y aviso legal</a>
        </span>
      </div>
    </footer>
  );
}
