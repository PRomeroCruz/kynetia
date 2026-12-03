/* Iconos de línea propios (24×24), sin librerías externas. */
const PATHS = {
  inicio: <path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z" />,
  hoy: <><circle cx="12" cy="12" r="9" /><path d="M8 12l3 3 5-6" /></>,
  entreno: <path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12" />,
  ejercicios: <><circle cx="12" cy="5" r="2" /><path d="M12 7v7l-4 6M12 14l4 6M7 10h10" /></>,
  comida: <path d="M7 3v8a2 2 0 0 0 4 0V3M9 11v10M16 3c-2 2-2 7 0 8v10" />,
  progreso: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  metabolismo: <path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5z" />,
  plan: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  amigos: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 19c.6-3.4 3-5.4 6-5.4s5.4 2 6 5.4" />
      <circle cx="17" cy="9" r="2.6" />
      <path d="M16 13.8c2.5.1 4.3 1.8 4.9 4.6" />
    </>
  ),
  perfil: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>,
  abajo: <path d="M6 9l6 6 6-6" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  cerrar: <path d="M6 6l12 12M18 6 6 18" />,
  fuego: <path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5z" />,
  pesa: <path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12" />,
  ruta: <><circle cx="6" cy="18" r="2" /><circle cx="18" cy="6" r="2" /><path d="M8 18h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7" /></>,
  balanza: <><rect x="3" y="4" width="18" height="16" rx="4" /><path d="M9 9a3 3 0 0 1 6 0M12 9l1.5-2" /></>,
  calendario: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4M8 15l2.5 2.5L16 13" /></>,
  trofeo: <path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v1a3 3 0 0 0 4 3M16 6h4v1a3 3 0 0 1-4 3M12 13v4M8 20h8M9 17h6" />,
  cronometro: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2.5M10 2h4" /></>,
  camara: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  escudo: <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />,
  gota: <path d="M12 3c3.5 4.5 6 7.6 6 10.5A6 6 0 0 1 6 13.5C6 10.6 8.5 7.5 12 3z" />,
  lupa: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>,
  estrella: <path d="M12 3l2.7 5.6 6.1.8-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1-4.4-4.3 6.1-.8z" />,
  plato: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /></>,
  luna: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></>,
  brujula: <><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></>,
  lapiz: <path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" />,
  papelera: <path d="M4 7h16M10 7V4h4v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />,
  bici: <><circle cx="6" cy="16" r="3.5" /><circle cx="18" cy="16" r="3.5" /><path d="M6 16l4-8h5l3 8M10 8l3 8M9 5h3" /></>,
  casco: <path d="M5 13c0-5 3-9 7-9s7 4 7 9v5h-4v-4h-2v6H9v-4H5zM12 4v6" />,
  laurel: <path d="M12 21c-5-3-8-8-7-14M12 21c5-3 8-8 7-14M7 9c-2 0-3-1-3-3M6 13c-2 0-3.5-1-4-3M17 9c2 0 3-1 3-3M18 13c2 0 3.5-1 4-3" />
};

export default function Icon({ name, size = 20 }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}
