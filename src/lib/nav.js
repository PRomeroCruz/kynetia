/* Navega a una sección; si ya estás en ella, la vuelve a abrir (para cambiar de pestaña) */
export function navigate(id) {
  if (window.location.hash.slice(1) === id) window.dispatchEvent(new Event('kynetia-nav'));
  else window.location.hash = id;
}
