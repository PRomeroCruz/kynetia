/* Tema de la app: 'oscuro', 'claro' o 'auto' (el del sistema) */
const media = () => window.matchMedia?.('(prefers-color-scheme: light)');

/* Oscuro por defecto; claro para leer al sol (piscina, pista); automático según el sistema */
export function resolveTheme(pref) {
  if (pref === 'claro') return 'light';
  if (pref === 'auto') return media()?.matches ? 'light' : 'dark';
  return 'dark';
}

export function applyTheme(pref, animate = false) {
  const root = document.documentElement;
  const theme = resolveTheme(pref);
  if (animate) {
    root.classList.add('theme-anim');
    setTimeout(() => root.classList.remove('theme-anim'), 400);
  }
  root.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f5f2ea' : '#060a14');
}

/* Antes de pintar nada, para que no parpadee */
export function applyStoredTheme() {
  try {
    const data = JSON.parse(localStorage.getItem('kynetia-data') || '{}');
    applyTheme(data.settings?.tema || 'oscuro');
  } catch {
    applyTheme('oscuro');
  }
}

export function watchSystemTheme(pref) {
  const m = media();
  if (!m || pref !== 'auto') return () => {};
  const on = () => applyTheme('auto', true);
  m.addEventListener('change', on);
  return () => m.removeEventListener('change', on);
}
