/* Lado de la etiqueta flotante de una gráfica: cerca de un borde se abre hacia dentro (no se corta) */
export const tipSide = (pct) => (pct > 0.66 ? 'right' : pct < 0.34 ? 'left' : '');
