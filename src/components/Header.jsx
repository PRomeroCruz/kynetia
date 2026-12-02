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
  const [collapsed, setCollapsed] = useState(false);
  const barRef = useRef(null);
  const navRef = useRef(null);
  const visible = SECTIONS.filter((s) => !s.hidden && (!s.admin || user?.role === 'admin'));

  // Cierra el menú del móvil al cambiar de sección
  useEffect(() => setOpen(false), [route]);

  // Si las secciones no caben en una línea, se pasan al botón de menú (nunca se parten en dos filas)
  useLayoutEffect(() => {
    const bar = barRef.current;
    const nav = navRef.current;
    if (!bar || !nav) return undefined;
    const measure = () => {
      if (window.innerWidth <= 979) return setCollapsed(false);
      const cs = getComputedStyle(bar);
      const gap = parseFloat(cs.columnGap) || 0;
      const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
      const others = [...bar.children].filter((c) => c !== nav && !c.classList.contains('menu-btn') && getComputedStyle(c).display !== 'none');
      const avail = bar.clientWidth - pad - others.reduce((a, c) => a + c.offsetWidth, 0) - gap * others.length;
      const links = [...nav.children];
      const need = links.reduce((a, c) => a + c.offsetWidth, 0) + (parseFloat(getComputedStyle(nav).columnGap) || 0) * (links.length - 1);
      setCollapsed(need > avail + 1);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(bar);
    return () => ro.disconnect();
  }, [visible.length, user, server]);

  return (
    <header className={`top ${open ? 'is-open' : ''} ${collapsed ? 'collapsed' : ''}`}>
      <div className="bar" ref={barRef}>
        <a className="brand" href="#inicio" aria-label="Kynetia, inicio">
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
        {!user && server === 'ok' && (
          <a className="enter-btn" href="#acceso">
            Entrar
          </a>
        )}
        {(user || server === 'none') && (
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
