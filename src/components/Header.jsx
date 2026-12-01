import { useEffect, useState } from 'react';
import Logo from './Logo.jsx';
import Icon from './Icon.jsx';
import Avatar from './Avatar.jsx';
import { SECTIONS } from '../data/sections.js';

export default function Header({ route, onSearch }) {
  const [open, setOpen] = useState(false);

  // Cierra el menú del móvil al cambiar de sección
  useEffect(() => setOpen(false), [route]);

  return (
    <header className={`top ${open ? 'is-open' : ''}`}>
      <div className="bar">
        <a className="brand" href="#inicio" aria-label="Kynetia, inicio">
          <Logo />
          <span className="wordmark">Kynetia</span>
        </a>

        <nav className="nav" id="menu" aria-label="Secciones">
          {SECTIONS.map((s) => (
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
        <a className="avatar" href="#perfil" aria-label="Perfil">
          <Avatar size={36} />
        </a>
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
