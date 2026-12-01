import { useStore } from '../store/StoreContext.jsx';
import { initials, isSafeImage } from '../lib/image.js';

/* Foto de perfil o, si no hay, las iniciales sobre el degradado de la marca. */
export default function Avatar({ size = 36, className = '' }) {
  const { state } = useStore();
  const { avatar, nombre } = state.settings;

  return (
    <span className={`avatar-img ${className}`} style={{ width: size, height: size, fontSize: size * 0.38 }}>
      {isSafeImage(avatar) ? <img src={avatar} alt="" width={size} height={size} /> : initials(nombre)}
    </span>
  );
}
