import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Logo from './Logo.jsx';
import Icon from './Icon.jsx';
import Avatar from './Avatar.jsx';
import { SECTIONS } from '../data/sections.js';
import { useAccount } from '../store/AccountContext.jsx';

const SYNC_LABEL = { saved: 'sincronizado', saving: 'guardando', offline: 'sin conexión', error: 'error al sincronizar', idle: '' };

export default function Header({ route, onSearch }) {
  const [open, setOpen] = useState(false);
  const { user, server, sync } = useAccount();
  const barRef = useRef(null);
  const navRef = useRef(null);
  const visible = SECTIONS.filter((s) => !s.hidden && !s.merged && (!s.admin || user?.role === 'admin'));

  // Cierra el menú del móvil al cambiar de sección
  useEffect(() => setOpen(false), [route]);

  // Alto real de la cabecera (cambia con la barra del iPhone y al encogerse al bajar):
  // la franja «Entrenando» se pega justo debajo, entera, sin quedar medio tapada
  useEffect(() => {
    const top = document.querySelector('.top');
    if (!top || typeof ResizeObserver === 'undefined') return undefined;
    const set = () => document.documentElement.style.setProperty('--head-h', `${top.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(top);
    return () => ro.disconnect();
  }, []);

  // Si las secciones no caben en una línea, se pasan al botón de menú (nunca se parten en dos filas)
  // Para que el menú quepa en una línea: 0 = completo, 1 = compacto (buscador solo con icono),
  // 2 = secciones más juntas, 3 = botón de menú. Se prueba del más grande al más pequeño antes de pintar.
  const [level, setLevel] = useState(0);
  const [, setTick] = useState(0);
  const lastWidth = useRef(0);

  const fits = () => {
    const bar = barRef.current;
    const nav = navRef.current;
    if (!bar || !nav) return true;
    const cs = getComputedStyle(bar);
    const gap = parseFloat(cs.columnGap) || 0;
    const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const others = [...bar.children].filter((c) => c !== nav && !c.classList.contains('menu-btn') && getComputedStyle(c).display !== 'none');
    const avail = bar.clientWidth - pad - others.reduce((a, c) => a + c.offsetWidth, 0) - gap * others.length;
    const links = [...nav.children];
    const need = links.reduce((a, c) => a + c.offsetWidth, 0) + (parseFloat(getComputedStyle(nav).columnGap) || 0) * (links.length - 1);
    return need <= avail + 1;
  };

  useLayoutEffect(() => {
    if (window.innerWidth <= 979) return;
    if (level < 3 && !fits()) setLevel(level + 1);
  });

  useLayoutEffect(() => {
    const bar = barRef.current;
    if (!bar) return undefined;
    // Al cambiar el ancho de la ventana se vuelve a probar desde el modo completo
    const ro = new ResizeObserver(() => {
      if (Math.abs(window.innerWidth - lastWidth.current) < 2) return;
      lastWidth.current = window.innerWidth;
      setLevel(0);
      setTick((t) => t + 1); // fuerza a medir otra vez aunque ya estuviera en 0
    });
    ro.observe(bar);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => setLevel(0), [visible.length, user, server]);
  const collapsed = level === 3;

  return (
    <header className={`top ${open ? 'is-open' : ''} ${level >= 1 ? 'compact' : ''} ${level === 2 ? 'tight' : ''} ${collapsed ? 'collapsed' : ''}`}>
      <div className="bar" ref={barRef}>
        <a className="brand" href="#hoy" aria-label="Kynetia, hoy">
          <Logo />
          <span className="wordmark">Kynetia</span>
        </a>

        <nav className="nav" id="menu" aria-label="Secciones" ref={navRef}>
          {visible.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className={route === s.id ? 'on' : undefined}
              aria-current={route === s.id ? 'page' : undefined}
            >
              <Icon name={s.icon} size={18} />
              {s.label}
            </a>
          ))}
        </nav>

        <button type="button" className="search-btn" onClick={onSearch} aria-label="Buscar (Ctrl + K)">
          <Icon name="lupa" size={18} />
          <span>Buscar</span>
          <kbd>Ctrl K</kbd>
        </button>
        {user && (
          <a className="avatar" href="#perfil" aria-label={user ? `Perfil · ${SYNC_LABEL[sync.status] || ''}` : 'Perfil'}>
            <Avatar size={36} />
            {user && <i className={`sync-dot ${sync.status}`} aria-hidden="true" />}
          </a>
        )}
        <button
          className="menu-btn"
          type="button"
          aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={open}
          aria-controls="menu"
          onClick={() => setOpen((o) => !o)}
        >
          <Icon name={open ? 'cerrar' : 'menu'} size={22} />
        </button>
      </div>
    </header>
  );
}
