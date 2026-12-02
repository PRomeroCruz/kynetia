/**
 * Recorta una imagen en cuadrado y la reduce a `size` px.
 * Devuelve un JPEG en base64 ligero (unos 15-25 KB) para guardarlo como foto de perfil.
 */
export async function resizeAvatar(file, size = 200) {
  if (!file || !file.type.startsWith('image/')) throw new Error('El archivo no es una imagen');
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    size,
    size
  );
  return canvas.toDataURL('image/jpeg', 0.85);
}

export const isSafeImage = (src) => typeof src === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(src);

export const initials = (name) =>
  ((name || '').replace(/[^\p{L}\s]/gu, ' ').trim() || 'K')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
