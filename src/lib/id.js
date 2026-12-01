/* Identificador único corto (crypto.randomUUID no funciona en http sin localhost, por ejemplo desde el móvil por wifi) */
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
